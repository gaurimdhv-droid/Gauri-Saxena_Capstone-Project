import { Router } from "express";
import * as agent from "../../../agent/debtCollectorAgent.js";
import * as debtSkill from "../../../skills/debtSkill.js";
import * as profileSkill from "../../../skills/profileSkill.js";
import * as reminderSkill from "../../../skills/reminderSkill.js";
import { InvalidShareError, type ShareMode } from "../../../skills/debtCalculationSkill.js";
import { NoEmailAddressError } from "../../../skills/emailSkill.js";
import { TONES, type ReminderContext, type Tone } from "../../ai/types.js";
import { escalationForFollowUp } from "../../../skills/escalationSkill.js";
import type { ExpenseDebt } from "../../database/database.js";
import type { AuthedRequest } from "../middleware/requireAuth.js";

export const debtsRouter = Router();

function isTone(value: unknown): value is Tone {
  return typeof value === "string" && (TONES as readonly string[]).includes(value);
}

async function toDebtPayload(userId: number, debt: ExpenseDebt) {
  const [expense, person] = await Promise.all([
    debtSkill.getExpenseById(userId, debt.expense_id),
    profileSkill.findPersonById(userId, debt.person_id),
  ]);
  return {
    id: debt.id,
    expenseId: debt.expense_id,
    personId: debt.person_id,
    personName: person?.name ?? null,
    personExists: Boolean(person),
    expenseExists: Boolean(expense),
    amount: debt.amount,
    currency: debt.currency,
    status: debt.status,
    message: debt.message,
    tone: debt.tone,
    messageEdited: Boolean(debt.message_edited),
    createdAt: debt.created_at,
    paidAt: debt.paid_at,
    expenseMerchant: expense?.merchant ?? null,
    expenseCategory: expense?.category ?? null,
    shareMode: debt.share_mode,
    additionalContext: debt.additional_context,
    desiredAction: debt.desired_action,
    selectedItems: debt.selected_items_json ? JSON.parse(debt.selected_items_json) : null,
  };
}

function isSelectedItems(value: unknown): value is Array<{ name: string; amount: number }> {
  return (
    Array.isArray(value) &&
    value.every(
      (v) => v && typeof v === "object" && typeof v.name === "string" && typeof v.amount === "number"
    )
  );
}

/** Person + share decision on an existing expense → creates the debt and its cached AI context. */
debtsRouter.post("/", async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const { expenseId, personId, mode, customAmount, additionalContext, desiredAction, selectedItems } =
    req.body ?? {};
  try {
    const { debt } = await agent.attachPersonToExpense(userId, {
      expenseId: Number(expenseId),
      personId: Number(personId),
      mode: mode as ShareMode,
      customAmount: customAmount !== undefined ? Number(customAmount) : undefined,
      additionalContext: additionalContext ?? null,
      desiredAction: desiredAction ?? null,
      selectedItems: isSelectedItems(selectedItems) ? selectedItems : null,
    });
    res.status(201).json(await toDebtPayload(userId, debt));
  } catch (error) {
    if (error instanceof InvalidShareError) {
      res.status(400).json({ error: error.message });
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    res.status(400).json({ error: message });
  }
});

debtsRouter.get("/", async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const debts = await debtSkill.listAllDebts(userId);
  res.json({ debts: await Promise.all(debts.map((d) => toDebtPayload(userId, d))) });
});

debtsRouter.get("/:id", async (req, res) => {
  const userId = (req as unknown as AuthedRequest).userId;
  const debt = await debtSkill.getDebt(userId, Number(req.params.id));
  if (!debt) {
    res.status(404).json({ error: "Debt not found." });
    return;
  }
  const [payload, expense, person, reminders] = await Promise.all([
    toDebtPayload(userId, debt),
    debtSkill.getExpenseById(userId, debt.expense_id),
    profileSkill.findPersonById(userId, debt.person_id),
    reminderSkill.historyForDebt(userId, debt.id),
  ]);
  res.json({
    ...payload,
    context: debt.context_json ? JSON.parse(debt.context_json) : null,
    expense,
    person,
    reminders,
  });
});

debtsRouter.post("/:id/generate-message", async (req, res) => {
  const userId = (req as unknown as AuthedRequest).userId;
  const debt = await debtSkill.getDebt(userId, Number(req.params.id));
  if (!debt) {
    res.status(404).json({ error: "Debt not found." });
    return;
  }
  if (!debt.context_json) {
    res.status(400).json({ error: "This debt has no context to generate from." });
    return;
  }
  const { tone, regenerate } = req.body ?? {};
  const context: ReminderContext = JSON.parse(debt.context_json);
  // No tone picker anymore: the tone comes from the escalation ladder (reminder 1 → Casual), and the
  // person's context may override it. An explicit `tone` in the body is still honored for API callers.
  const forcedTone = isTone(tone) ? tone : undefined;
  const escalation = forcedTone
    ? undefined
    : escalationForFollowUp(context.history.remindersForThisDebt, context.person.formalityLocked);

  try {
    const { debt: updated, reasoning } = await agent.generateDraft(userId, {
      debt,
      context,
      forcedTone,
      ladderTone: escalation?.tone,
      escalationNote: escalation?.note,
      regenerate: Boolean(regenerate),
    });
    res.json({ ...(await toDebtPayload(userId, updated)), reasoning });
  } catch (error) {
    // AI failures never reach here (messageDraftSkill falls back to the built-in library) — only
    // something like a database error can.
    console.error("Saving the drafted message failed:", error);
    res.status(500).json({ error: "Couldn't save the message. Try again." });
  }
});

debtsRouter.patch("/:id/message", async (req, res) => {
  const userId = (req as unknown as AuthedRequest).userId;
  const debt = await debtSkill.getDebt(userId, Number(req.params.id));
  if (!debt) {
    res.status(404).json({ error: "Debt not found." });
    return;
  }
  const message = String(req.body?.message ?? "").trim();
  if (!message) {
    res.status(400).json({ error: "Message cannot be empty." });
    return;
  }
  const updated = await agent.editDraft(userId, debt.id, message);
  res.json(await toDebtPayload(userId, updated!));
});

debtsRouter.post("/:id/send", async (req, res) => {
  const userId = (req as unknown as AuthedRequest).userId;
  const debt = await debtSkill.getDebt(userId, Number(req.params.id));
  if (!debt) {
    res.status(404).json({ error: "Debt not found." });
    return;
  }
  const person = await profileSkill.findPersonById(userId, debt.person_id);
  if (!person) {
    res.status(400).json({ error: "This debt has no linked person." });
    return;
  }

  // Idempotency guard against a genuine double-send (two rapid clicks, two tabs, a retried
  // request) — the database, not just the frontend's disabled-button state, is the source of
  // truth for whether this debt has already been sent.
  const history = await reminderSkill.historyForDebt(userId, debt.id);
  const alreadySent = history.some((r) => r.status === "SENT");
  if (alreadySent) {
    res.json({ success: true, note: "Already sent by email." });
    return;
  }

  try {
    const result = await agent.sendReminder(userId, debt, person);
    if (!result.success) {
      res.status(502).json({ error: result.error });
      return;
    }
    res.json({ success: true, note: "Sent by email." });
  } catch (error) {
    if (error instanceof NoEmailAddressError) {
      res.status(400).json({ error: error.message, noEmail: true });
      return;
    }
    const message = error instanceof Error ? error.message : "Couldn't send the email.";
    res.status(400).json({ error: message });
  }
});

debtsRouter.post("/:id/paid", async (req, res) => {
  const userId = (req as unknown as AuthedRequest).userId;
  const updated = await agent.markDebtPaid(userId, Number(req.params.id));
  if (!updated) {
    res.status(404).json({ error: "Debt not found." });
    return;
  }
  res.json(await toDebtPayload(userId, updated));
});

/** Removes this debt ("send request") and its own send-history only — never the person or expense it references. */
debtsRouter.delete("/:id", async (req, res) => {
  const userId = (req as unknown as AuthedRequest).userId;
  const removed = await agent.removeDebt(userId, Number(req.params.id));
  if (!removed) {
    res.status(404).json({ error: "Debt not found." });
    return;
  }
  res.status(204).end();
});
