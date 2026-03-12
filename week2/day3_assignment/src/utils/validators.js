function validateAmount(amount) {
  return Number.isInteger(amount) && amount >= 1;
}

function validateCurrency(currency) {
  return typeof currency === 'string' && currency.length === 3;
}

function validateEmail(email) {
  return (
    typeof email === 'string' &&
    email.length > 0 &&
    email.includes('@') &&
    email.includes('.')
  );
}

function generateId(prefix) {
  // Mix timestamp with random base36 to reduce collisions in tests.
  const rand = Math.random().toString(36).slice(2, 10);
  const time = Date.now().toString(36);
  return `${prefix}_${time}${rand}`;
}

module.exports = {
  validateAmount,
  validateCurrency,
  validateEmail,
  generateId,
};
