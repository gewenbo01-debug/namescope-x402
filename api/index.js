import { routeRequest } from "../src/router.js";

export default async function handler(req, res) {
  try {
    await routeRequest(req, res);
  } catch (err) {
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    }
    res.end(JSON.stringify({ error: "Internal Server Error", detail: err.message }));
  }
}
