export type TemplateVars = {
  client_name?: string;
  client_email?: string;
  policy_number?: string;
  amount?: string;
  due_date?: string;
  company_name?: string;
  [key: string]: string | undefined;
};

/** Replace {{variable}} placeholders in a template string */
export function renderTemplate(template: string, vars: TemplateVars): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? `{{${key}}}`);
}

/** All recognised variables with human-readable labels */
export const TEMPLATE_VARIABLES = [
  { key: "client_name", label: "Client Name" },
  { key: "client_email", label: "Client Email" },
  { key: "policy_number", label: "Policy Number" },
  { key: "amount", label: "Payment Amount" },
  { key: "due_date", label: "Payment Due Date" },
  { key: "company_name", label: "Your Company Name" },
];
