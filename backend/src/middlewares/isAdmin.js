
const isAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      message: "No estás autenticado",
    });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({
      message: "Acceso denegado: necesitás permisos de administrador",
    });
  }

  next();
};

module.exports = isAdmin;