import { Router } from "express";
import * as agent from "../../../agent/debtCollectorAgent.js";
import * as profileSkill from "../../../skills/profileSkill.js";
import * as debtSkill from "../../../skills/debtSkill.js";
import * as reminderSkill from "../../../skills/reminderSkill.js";
import type { ExpenseDebt, Person, PersonWithStats } from "../../database/database.js";
import type { AuthedRequest } from "../middleware/requireAuth.js";

export const peopleRouter = Router();

function toPersonSummary(p: PersonWithStats) {
  return {
    id: p.id,
    name: p.name,
    email: p.email,
    relationship: p.relationship,
    phoneNumber: p.phone_number,
    totalOwed: p.total_owed,
    openDebts: p.open_debts,
    keepFormal: Boolean(p.keep_formal),
  };
}

function toPersonPayload(p: Person) {
  return {
    id: p.id,
    name: p.name,
    email: p.email,
    relationship: p.relationship,
    notes: p.notes,
    phoneNumber: p.phone_number,
    keepFormal: Boolean(p.keep_formal),
  };
}

peopleRouter.get("/", async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const people = await profileSkill.listPeople(userId);
  res.json({ people: people.map(toPersonSummary) });
});

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Empty/missing is allowed (email is optional); anything else must look like an email address. */
function isValidOptionalEmail(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  const trimmed = String(value).trim();
  return trimmed === "" || EMAIL_PATTERN.test(trimmed);
}

peopleRouter.post("/", async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const { name, email, relationship, notes, phoneNumber, keepFormal } = req.body ?? {};
  if (!name?.trim()) {
    res.status(400).json({ error: "Name is required." });
    return;
  }
  if (!isValidOptionalEmail(email)) {
    res.status(400).json({ error: "That doesn't look like a valid email address." });
    return;
  }

  try {
    const person = await profileSkill.addPerson(userId, {
      name: name.trim(),
      email: email?.trim() || undefined,
      relationship: relationship?.trim() || undefined,
      notes: notes?.trim() || undefined,
      phoneNumber: phoneNumber?.trim() || undefined,
      keepFormal: Boolean(keepFormal),
    });
    res.status(201).json(toPersonPayload(person));
  } catch {
    res.status(500).json({ error: "Could not create person." });
  }
});

async function buildPersonDetail(userId: number, person: Person) {
  const debtRows = await debtSkill.getDebtsByPerson(userId, person.id);
  const debts = await Promise.all(
    debtRows.map(async (d) => {
      const expense = await debtSkill.getExpenseById(userId, d.expense_id);
      return {
        id: d.id,
        expenseId: d.expense_id,
        amount: d.amount,
        status: d.status,
        createdAt: d.created_at,
        paidAt: d.paid_at,
        merchant: expense?.merchant ?? null,
        category: expense?.category ?? null,
      };
    })
  );

  return {
    ...toPersonPayload(person),
    debts,
    reminders: await reminderSkill.historyForPerson(userId, person.id),
  };
}

peopleRouter.get("/:id", async (req, res) => {
  const userId = (req as unknown as AuthedRequest).userId;
  const id = Number(req.params.id);
  const person = await profileSkill.findPersonById(userId, id);
  if (!person) {
    res.status(404).json({ error: "Person not found." });
    return;
  }
  res.json(await buildPersonDetail(userId, person));
});

peopleRouter.patch("/:id", async (req, res) => {
  const userId = (req as unknown as AuthedRequest).userId;
  const id = Number(req.params.id);
  const { name, email, relationship, notes, phoneNumber, keepFormal } = req.body ?? {};
  if (!isValidOptionalEmail(email)) {
    res.status(400).json({ error: "That doesn't look like a valid email address." });
    return;
  }
  const updated = await profileSkill.editPerson(userId, id, {
    name: name !== undefined ? name : undefined,
    relationship: relationship !== undefined ? relationship : undefined,
    notes: notes !== undefined ? notes : undefined,
    phoneNumber: phoneNumber !== undefined ? phoneNumber : undefined,
    email: email !== undefined ? email : undefined,
    keepFormal: keepFormal !== undefined ? Boolean(keepFormal) : undefined,
  });
  if (!updated) {
    res.status(404).json({ error: "Person not found." });
    return;
  }
  res.json(await buildPersonDetail(userId, updated));
});

/**
 * Removes this person. Their debts (and those debts' reminder history) can't outlive them — a real
 * foreign key — so by default a person with debts is refused with a clear message; with
 * `?withDebts=true` (what the app sends, after the user confirms) those debts are removed first,
 * then the person. Shared expenses are never touched either way.
 */
peopleRouter.delete("/:id", async (req, res) => {
  const userId = (req as unknown as AuthedRequest).userId;
  const id = Number(req.params.id);
  const attachedDebts = await debtSkill.getDebtsByPerson(userId, id);
  if (attachedDebts.length > 0) {
    if (req.query.withDebts !== "true") {
      res.status(409).json({
        error: `${attachedDebts.length} debt(s) are still attached to this person. Remove ${
          attachedDebts.length === 1 ? "it" : "them"
        } first, then you can delete this person.`,
      });
      return;
    }
    for (const debt of attachedDebts) await agent.removeDebt(userId, debt.id);
  }
  const removed = await agent.removePerson(userId, id);
  if (!removed) {
    res.status(404).json({ error: "Person not found." });
    return;
  }
  res.status(204).end();
});
