import { tool } from 'langchain';
import { z } from 'zod';

const expenses = [
  { id: 1, category: 'food', amount: 450 },
  { id: 2, category: 'travel', amount: 1200 },
  { id: 3, category: 'shopping', amount: 2500 },
  { id: 4, category: 'food', amount: 800 },
  { id: 5, category: 'entertainment', amount: 1500 },
  { id: 6, category: 'travel', amount: 600 },
  { id: 7, category: 'food', amount: 950 },
  { id: 8, category: 'shopping', amount: 3000 },
  { id: 9, category: 'utilities', amount: 1800 },
  { id: 10, category: 'entertainment', amount: 700 }
];
const monthlyBudget = 20000;

export function totalExpenses(records = expenses) {
  return records.reduce((total, expense) => total + expense.amount, 0);
}

export function expenseBreakdown(records = expenses) {
  const totals = {};
  for (const { category, amount } of records) {
    totals[category] = (totals[category] ?? 0) + amount;
  }
  return totals;
}

export function categoryExpenses(category) {
  const normalized = category.trim().toLowerCase();
  const totals = expenseBreakdown();
  return Object.hasOwn(totals, normalized) ? totals[normalized] : undefined;
}

export function budgetStatus(proposedAmount) {
  const total = totalExpenses();
  const remaining = monthlyBudget - total;
  const status = { budget: monthlyBudget, total, remaining };
  if (proposedAmount !== undefined) {
    const projectedTotal = total + proposedAmount;
    const projectedRemaining = monthlyBudget - projectedTotal;
    return { ...status, proposedAmount, projectedTotal, projectedRemaining, overBudgetBy: Math.max(0, -projectedRemaining) };
  }
  return status;
}

export const tools = [
  tool(() => {
    console.log('[internal] get_total_expenses');
    return { total: totalExpenses() };
  }, {
    name: 'get_total_expenses',
    description: 'Get total recorded spending for the month in INR.',
    schema: z.object({})
  }),
  tool(({ category }) => {
    const total = categoryExpenses(category);
    console.log('[internal] get_category_expenses', total === undefined ? '(no match)' : category.toLowerCase());
    return total === undefined ? 'No expenses are recorded for this category.' : { category: category.toLowerCase(), total };
  }, {
    name: 'get_category_expenses',
    description: 'Get recorded spending in INR for one expense category.',
    schema: z.object({ category: z.string().trim().min(1).describe('Expense category, such as food or travel') })
  }),
  tool(() => {
    console.log('[internal] get_expense_breakdown');
    return expenseBreakdown();
  }, {
    name: 'get_expense_breakdown',
    description: 'Get spending by category in INR for comparisons and savings suggestions.',
    schema: z.object({})
  }),
  tool(({ proposedAmount }) => {
    console.log('[internal] get_budget_status', proposedAmount ?? '(current month)');
    return budgetStatus(proposedAmount);
  }, {
    name: 'get_budget_status',
    description: 'Get budget, spending and remaining balance in INR. Include the proposed amount when checking an extra purchase.',
    schema: z.object({ proposedAmount: z.number().nonnegative().optional().describe('Additional proposed spending in INR') })
  })
];
