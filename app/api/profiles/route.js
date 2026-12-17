import {database} from "../../../server/database.mjs";
import {json, respond} from "../../../server/http.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return respond(() => database().list());
}

export function PUT(request) {
  return respond(async () => {
    const {id, revision, record} = await json(request);
    return database().save(id, revision, record);
  });
}

export function PATCH(request) {
  return respond(async () => {
    const {id} = await json(request);
    database().select(id);
    return {selected:id};
  });
}

export function POST(request) {
  return respond(async () => {
    const {profiles} = await json(request, 8*1024*1024);
    return {added:database().importProfiles(profiles),...database().list()};
  });
}
