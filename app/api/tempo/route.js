import {database} from "../../../server/database.mjs";
import {json, respond} from "../../../server/http.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request) {
  const params = new URL(request.url).searchParams;
  return respond(() => database().tempo(params.get("id"),params.get("level") ?? undefined));
}

export function POST(request) {
  return respond(async () => database().saveTempo(await json(request, 4096)));
}
