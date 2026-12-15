export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    firstName: user.firstName,
    email: user.email,
    role: user.role,
    status: user.status,
    joinedAt: user.joinedAt,
  };
}

export function decimalToNumber(value) {
  return value == null ? null : Number(value);
}
