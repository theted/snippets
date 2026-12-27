const LATENCY_MS = 500;

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

module.exports = async (req, res, next) => {
  await wait(LATENCY_MS); // slow down dem requests

  // json-server has no counts. No content, rather than its 404, makes the app count for itself.
  if (req.path === '/snippets/facets') {
    res.status(204).end();
    return;
  }

  // It would look for the whole phrase, the app looks for each word: leave searching to the app.
  delete req.query.q;
  next();
};
