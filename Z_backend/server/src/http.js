export function check(condition, status, message) {
  if (!condition) throw Object.assign(new Error(message), { status });
}

export function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function paginate(query, params) {
  const page = Number(params.page ?? 1);
  const limit = Number(params.limit ?? 25);
  check(Number.isSafeInteger(page) && page >= 1 && page <= 1000000 &&
    Number.isInteger(limit) && limit >= 1 && limit <= 100, 400, "Pagination invalide.");
  return query.skip((page - 1) * limit).limit(limit);
}

export function handleError(error, req, res, next) {
  if (error.code === 11000) return res.status(409).json({ message: "Compte ou relation déjà existante." });
  if (["ValidationError", "CastError", "MulterError"].includes(error.name)) {
    return res.status(400).json({ message: "Données invalides ou fichier trop volumineux." });
  }
  if (error.type === "entity.parse.failed" || error.type === "entity.too.large") {
    return res.status(400).json({ message: "Corps de requête invalide." });
  }
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ message: error.message });
  }
  if (error.status === 503) return res.status(503).json({ message: "SPOTIFY_UNAVAILABLE" });
  console.error(error.name, error.code);
  res.status(500).json({ message: "Erreur interne du serveur." });
}
