const express = require('express');
const AuthContoller  = require('../../auth/controllers/AuthController.js');
const DireccionesController = require('../../dashboard/direcciones/controllers/DireccionesController.js');

module.exports = function createRouterCliente(dbService,config) {
    const router = express.Router();
    const authController = new AuthContoller( dbService,{ 
                                                            jwtSecret: config.jwtSecret, 
                                                            jwtExpiresIn: config.jwtExpiresIn,
                                                            clientId: config.googleClientId,
                                                            clientSecret: config.googleClientSecret,
                                                            redirectUri: config.googleRedirectUri
                                                        } );
    
    router.post('/Login', authController.login() );
    router.post('/Registro', authController.registro() );
    router.get('/LoginGoogle', authController.loginGoogle() );
    router.get('/LoginGoogleCallback', authController.loginGoogleCallback() );

    // ---- Direcciones (en su propio controlador, NO en el AuthController) ----
    // TODO Bloque 3: poner authController.verificarAccessToken() delante de todas estas rutas.
    const direccionesController = new DireccionesController(dbService, {
                                                            geoApiUrl: config.geoApiUrl,
                                                            geoApiClientId: config.geoApiClientId,
                                                            geoApiClientSecret: config.geoApiClientSecret
                                                        });

    router.get('/Direcciones/Provincias', direccionesController.getProvincias() );
    router.get('/Direcciones/Poblaciones', direccionesController.getPoblaciones() );

    return router;}
