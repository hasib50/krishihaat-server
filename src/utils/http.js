export const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
export const send = (fn) => async (req, res) => res.json(await fn(req));
export const pick = (obj = {}, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
