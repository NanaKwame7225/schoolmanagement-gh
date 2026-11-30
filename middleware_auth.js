const jwt = require('jsonwebtoken');

async function requireSchoolAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'No token' });
  try {
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    const { User } = require('./models_index');
    const user = await User.findOne({ _id: decoded.id, schoolId: decoded.schoolId }).select('_id tokenVersion mustChangePassword active');
    if (!user || user.active === false || (decoded.tokenVersion || 0) !== (user.tokenVersion || 0)) {
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
    req.user = decoded;
    if (user.mustChangePassword && req.path !== '/change-password') {
      return res.status(403).json({ error: 'PASSWORD_CHANGE_REQUIRED', mustChangePassword: true });
    }
    next();
  } catch { res.status(401).json({ error: 'Invalid token' }); }
}

function requireMaster(req, res, next) {
  if (req.user?.role !== 'master') return res.status(403).json({ error: 'Master admin only' });
  next();
}

async function requireSuperAdmin(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'No token' });
  try {
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    if (decoded.type !== 'superadmin') return res.status(403).json({ error: 'Super admin only' });
    const { SuperAdmin } = require('./models_index');
    const admin = await SuperAdmin.findById(decoded.id).select('_id tokenVersion');
    if (!admin || (decoded.tokenVersion || 0) !== (admin.tokenVersion || 0)) {
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
    req.superAdmin = decoded;
    next();
  } catch { res.status(401).json({ error: 'Invalid token' }); }
}

module.exports = { requireSchoolAuth, requireMaster, requireSuperAdmin };
