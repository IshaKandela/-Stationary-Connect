export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    const role = req.activeRole || req.user?.roles?.[0];
    if (!role || !allowedRoles.includes(role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }
    next();
  };
}
