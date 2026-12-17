import {GameError} from "./database.mjs";

export async function respond(action) {
  try {
    return Response.json(await action(), {headers:{"Cache-Control":"no-store"}});
  } catch (error) {
    if (error instanceof GameError) return Response.json({error:error.message}, {status:error.status});
    if (error instanceof SyntaxError) return Response.json({error:"Ongeldige JSON."}, {status:400});
    console.error(error);
    return Response.json({error:"Opslaan of ophalen is nu niet gelukt."}, {status:500});
  }
}

export async function json(request, limit = 2*1024*1024) {
  if (Number(request.headers.get("content-length")) > limit) throw new GameError(413,"Dit bestand is te groot.");
  const text = await request.text();
  if (Buffer.byteLength(text) > limit) throw new GameError(413,"Dit bestand is te groot.");
  const result = JSON.parse(text);
  if (!result || typeof result !== "object" || Array.isArray(result)) throw new GameError(400,"Ongeldige aanvraag.");
  return result;
}
