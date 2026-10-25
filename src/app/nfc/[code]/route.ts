/** Redirect each printed NFC URL to that bracelet's public passport. */
export function GET(_request: Request, { params }: { params: { code: string } }) {
  if (!/^[A-Z0-9]{3,12}$/.test(params.code)) {
    return new Response("Not found", { status: 404 });
  }

  // A relative Location keeps the host used for this request behind Vercel's proxy.
  return new Response(null, {
    status: 307,
    headers: { Location: `/bracelet/${params.code}` }
  });
}
