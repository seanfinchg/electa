// A failure detail can quote the request (some fetch errors echo the URL). The lookup query is a
// visitor's home address, so it is cut out, raw and URL-encoded, before anything is logged.
export const redactAddress = (detail: string, address: string): string => {
  if (address === "") return detail;
  const forms = new Set([
    address,
    encodeURIComponent(address),
    new URLSearchParams({ address }).toString().slice("address=".length),
  ]);
  let redacted = detail;
  for (const form of forms) redacted = redacted.replaceAll(form, "[address]");
  return redacted;
};
