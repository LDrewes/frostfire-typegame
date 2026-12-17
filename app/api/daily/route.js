import {database} from "../../../server/database.mjs";
import {json, respond} from "../../../server/http.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request) {
  return respond(() => database().daily(new URL(request.url).searchParams.get("id")));
}

export function POST(request) {
  return respond(async () => {
    const {id} = await json(request);
    return database().claim(id);
  });
}
