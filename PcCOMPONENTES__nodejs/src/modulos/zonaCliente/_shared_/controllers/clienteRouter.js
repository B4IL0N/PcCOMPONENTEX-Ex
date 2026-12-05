const express = require('express');
const AuthContoller = require('../../auth/controllers/AuthController.js');
const DireccionesController = require('../../dashboard/direcciones/controllers/DireccionesController.js');

module.exports = function createRouterCliente(dbService, config) {
    const router = express.Router();
    const authController = new AuthContoller(dbService, {
        jwtSecret: config.jwtSecret,
        jwtExpiresIn: config.jwtExpiresIn,
        clientId: config.googleClientId,
        clientSecret: config.googleClientSecret,
        redirectUri: config.googleRedirectUri
    });

    router.post('/Login', authController.login());
    router.post('/Registro', authController.registro());
    router.get('/LoginGoogle', authController.loginGoogle());
    router.get('/LoginGoogleCallback', authController.loginGoogleCallback());

    // ---- Direcciones (van en su propio controlador, no en el AuthController) ----
    const direccionesController = new DireccionesController(dbService, {
        geoApiUrl: config.geoApiUrl,
        geoApiClientId: config.geoApiClientId,
        geoApiClientSecret: config.geoApiClientSecret
    });

    // Todas las rutas de direcciones llevan delante el middleware: si el accessToken no vale -> 401 y codigo 2.
    router.get('/Direcciones/Provincias', authController.verificarAccessToken(), direccionesController.getProvincias());
    router.get('/Direcciones/Poblaciones', authController.verificarAccessToken(), direccionesController.getPoblaciones());
    router.post('/Direcciones', authController.verificarAccessToken(), direccionesController.alta());
    router.put('/Direcciones/:idDireccion', authController.verificarAccessToken(), direccionesController.modificar());
    router.delete('/Direcciones/:idDireccion', authController.verificarAccessToken(), direccionesController.eliminar());

    return router;
}