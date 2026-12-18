module.exports = async (req, res, next) => {
  try {
    if (!req.user.isAdmin) {
      return res.status(403).send({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }
    next();
  } catch (error) {
    console.error('Admin middleware error:', error);
    res.status(500).send({
      success: false,
      message: 'Server error in admin middleware.'
    });
  }
};