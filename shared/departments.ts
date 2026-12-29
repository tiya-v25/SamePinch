export const DEPARTMENTS = ['Engineering', 'Product', 'Design', 'Sales', 'Marketing', 'Support', 'Finance', 'HR', 'Operations', 'IT', 'Admin', 'Legal'];

// "HR", "hr team" and "Human Resources" are one department. Without this, two people from the
// same team could be paired up as if they'd never met.
const ALIASES: Record<string, string> = {
  engineering: 'engineer engineers eng tech technology dev devs developer developers development software backend frontend qa testing',
  product: 'pm products productmanagement', design: 'designer designers ux ui uiux creative',
  sales: 'bd businessdevelopment presales', marketing: 'growth content brand socialmedia',
  support: 'customersupport customersuccess cs customerservice cx', finance: 'accounts accounting account payroll',
  hr: 'humanresources people peopleops talent recruitment recruiting hiring', operations: 'ops operation logistics',
  it: 'itsupport infra infrastructure', admin: 'administration facilities reception', legal: 'compliance',
};
const lookup = new Map(Object.entries(ALIASES).flatMap(([name, others]) => [name, ...others.split(' ')].map((o) => [o, DEPARTMENTS.find((d) => d.toLowerCase() === name)!])));

export function department(text: string): string {
  const plain = text.toLowerCase().replace(/&/g, 'and').replace(/\b(team|dept|department|the)\b/g, '').replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  const tidy = text.trim().replace(/\s+/g, ' ');
  return lookup.get(plain) ?? tidy.charAt(0).toUpperCase() + tidy.slice(1);
}
