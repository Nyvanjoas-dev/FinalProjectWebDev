export function publicProfile(user) {
  if (!user) return null;
  return {
    id: user.id,
    firstName: user.firstName,
    role: user.role,
    joinedAt: user.joinedAt,
  };
}

export function publicUser(user) {
  if (!user) return null;
  return {
    ...publicProfile(user),
    email: user.email,
    disabled: user.disabled,
  };
}

export function decimalToNumber(value) {
  return value == null ? null : Number(value);
}
