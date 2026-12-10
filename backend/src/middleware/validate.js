/** validate({ body, query, params }) — zod sxemalari bilan tekshiradi va tozalangan qiymatni req ga yozadi */
export const validate = (schemas) => (req, res, next) => {
  try {
    for (const key of ['params', 'query', 'body']) {
      if (schemas[key]) {
        const parsed = schemas[key].parse(req[key] ?? {});
        if (key === 'query') req.validatedQuery = parsed;
        else req[key] = parsed;
      }
    }
    next();
  } catch (err) {
    next(err);
  }
};
