// Shared by the public form and server. Notification metadata must stay on one line.
export function isSingleLineContactField(value: string): boolean {
  return Array.from(value).every((character) => {
    const code = character.charCodeAt(0);
    return code >= 32 && !(code >= 127 && code <= 159) && code !== 0x2028 && code !== 0x2029;
  });
}

export function isContactEmail(value: string): boolean {
  return value.length <= 254 && isSingleLineContactField(value) &&
    /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(value);
}
