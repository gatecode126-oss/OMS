// Roles trusted to act on other people's records. Anything else, custom roles included, is self-service.
const PRIVILEGED = ['super_admin', 'company_admin', 'hr', 'hr_manager', 'manager', 'branch_manager', 'branch_admin', 'finance_manager'];

export const isSelfService = (role) => !PRIVILEGED.includes(role);

export const forbidden = (message = 'Access forbidden. You do not possess the required system permissions to access this domain.') => {
  const err = new Error(message);
  err.statusCode = 403;
  return err;
};
