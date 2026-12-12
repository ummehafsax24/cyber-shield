
const sanitizeInput = (req, res, next) => {
  const checkValue = (value) => {
    if (typeof value === "string") {
      return value.trim();
    }

    if (value === null || typeof value !== "object") {
      return value;
    }

    if (Array.isArray(value)) {
      return value.map(checkValue);
    }

    const sanitized = {};

    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith("$") || key.includes(".")) {
        continue;
      }

      sanitized[key] = checkValue(val);
    }

    return sanitized;
  };

  if (req.body && typeof req.body === "object") {
    req.body = checkValue(req.body);
  }

  next();
};

module.exports = { sanitizeInput };
