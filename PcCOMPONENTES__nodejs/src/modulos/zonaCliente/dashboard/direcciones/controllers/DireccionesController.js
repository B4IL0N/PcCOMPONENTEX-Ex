const GeoApiService = require('./services/GeoApiService.js');
const ResponseApi = require('../../../../_shared_/models/ResponseAPI.js');
const { ValidationError, NotFoundError } = require('../../../../_shared_/models/errors.js');
const Direccion = require('../models/Direccion.js');
const { ObjectId } = require('mongodb');

// ---- Funciones de ayuda (solo las usa este controlador) ----

// Pasa las direcciones que hay en Mongo a objetos Direccion para poder trabajar con ellas.
function leerDirecciones(cliente) {
    return (cliente.direcciones || []).map(d => Direccion.fromPrimitives(d));
}

// Que nadie mande, por ejemplo, Madrid como provincia y un pueblo de Álava como población.
function comprobarProvinciaPoblacion(direccion) {
    if (direccion.poblacion.CPRO !== direccion.provincia.CPRO) {
        throw new ValidationError('La población no pertenece a la provincia elegida');
    }
}

// REGLA DE LA PREDETERMINADA (la usan alta y modificar).
// "elegida" es la dirección que se está guardando; "otras" son las demás del cliente.
// - Si la elegida es predeterminada: se lo quitamos a las demás DE SU MISMO TIPO (envío o facturación).
// - Si no lo es, pero no queda ninguna predeterminada de su tipo (p. ej. es la primera): pasa a serlo ella.
// Así siempre hay exactamente UNA predeterminada por tipo.
function aplicarPredeterminada(otras, elegida) {
    const delMismoTipo = otras.filter(d => d.tipo === elegida.tipo);
    if (elegida.esPredeterminada) {
        delMismoTipo.forEach(d => { d.esPredeterminada = false; });
    } else if (!delMismoTipo.some(d => d.esPredeterminada)) {
        elegida.esPredeterminada = true;
    }
}

// Controlador de todo lo relacionado con las direcciones del cliente.
// Va aparte del AuthController: ese solo se encarga de la autenticación.
class DireccionesController {
    constructor(dbService, { geoApiUrl, geoApiClientId, geoApiClientSecret }) {
        this.dbService = dbService;
        this.geoApiService = new GeoApiService({
            geoApiUrl,
            clientId: geoApiClientId,
            clientSecret: geoApiClientSecret
        });
    }
    // getProvincias realiza la petición a la geoApi para obtener la lista de provincias y devuelve un array de objetos planos con CPRO y PRO.
    // GET /api/Cliente/Direcciones/Provincias
    getProvincias() {
        return async (req, res) => {
            try {
                const provincias = await this.geoApiService.getProvincias();
                // Pasamos los modelos a objetos planos antes de mandarlos a React
                res.status(200).json(new ResponseApi(0, 'Provincias obtenidas', { provincias: provincias.map(p => p.toPrimitives()) }).toPrimitives());
            } catch (error) {
                console.log(`Error en DireccionesController.getProvincias: ${error.message}`);
                // Status 200 + codigo 1, como hace el AuthController: el 401 lo reservamos para "sesión no válida".
                res.status(200).json(new ResponseApi(1, `Error al obtener las provincias: ${error.message}`, null).toPrimitives());
            }
        };
    }

    //comprobamos que venga el codProv, si viene...
    // geoApi ya dirá si esta OK o no...
    getPoblaciones() {
        return async (req, res) => {
            try {
                const codProv = req.query.codProv;
                // Si no nos dicen la provincia, no tiene sentido molestar a la geoApi
                if (!codProv) {
                    return res.status(200).json(new ResponseApi(1, 'Falta el código de provincia (codProv)', null).toPrimitives());
                }
                const poblaciones = await this.geoApiService.getPoblaciones(codProv);
                res.status(200).json(new ResponseApi(0, 'Poblaciones obtenidas', { poblaciones: poblaciones.map(p => p.toPrimitives()) }).toPrimitives());
            } catch (error) {
                console.log(`Error en DireccionesController.getPoblaciones: ${error.message}`);
                res.status(200).json(new ResponseApi(1, `Error al obtener las poblaciones: ${error.message}`, null).toPrimitives());
            }
        };
    }

    // Guarda en Mongo el array COMPLETO ya calculado por el servidor y lo devuelve en formato plano
    // (React lo usa para refrescar su lista). Nunca guardamos un array que venga de React.
    async guardarDirecciones(idCliente, direcciones) {
        const primitivas = direcciones.map(d => d.toPrimitives());
        const resultado = await this.dbService.updateOne('clientes', { _id: idCliente }, { $set: { direcciones: primitivas } });
        if (resultado.matchedCount === 0) throw new NotFoundError('No se ha encontrado el cliente al guardar');
        return primitivas;
    }

    // POST /api/Cliente/Direcciones      body: { direccion }
    alta() {
        return async (req, res) => {
            try {
                // Si React manda un _id, lo ignoramos: el _id de una dirección nueva lo pone el SERVIDOR.
                const datos = req.body?.direccion ?? {};
                const nueva = new Direccion({ ...datos, _id: new ObjectId().toString() }); // lanza ValidationError si falta algo
                comprobarProvinciaPoblacion(nueva);

                // Partimos de lo que hay en la BD de ESTE cliente (req.cliente lo dejó verificarAccessToken).
                const direcciones = leerDirecciones(req.cliente);
                aplicarPredeterminada(direcciones, nueva);
                direcciones.push(nueva);

                const guardadas = await this.guardarDirecciones(req.cliente._id, direcciones);
                res.status(200).json(new ResponseApi(0, 'Dirección añadida', { direcciones: guardadas }).toPrimitives());
            } catch (error) {
                console.log(`Error en DireccionesController.alta: ${error.message}`);
                res.status(200).json(new ResponseApi(1, `Error al añadir la dirección: ${error.message}`, null).toPrimitives());
            }
        };
    }

    // PUT /api/Cliente/Direcciones/:idDireccion      body: { direccion }
    modificar() {
        return async (req, res) => {
            try {
                const { idDireccion } = req.params;
                const direcciones = leerDirecciones(req.cliente);

                // Solo se puede modificar una dirección que sea de ESTE cliente.
                const actual = direcciones.find(d => d._id === idDireccion);
                if (!actual) throw new NotFoundError('Esa dirección no existe en tu cuenta');

                // El _id y el tipo (envío/facturación) NO se pueden cambiar: los cogemos de la que ya había.
                const datos = req.body?.direccion ?? {};
                const editada = new Direccion({ ...datos, _id: actual._id, tipo: actual.tipo });
                comprobarProvinciaPoblacion(editada);

                const otras = direcciones.filter(d => d._id !== idDireccion);
                aplicarPredeterminada(otras, editada);
                // Sustituimos la antigua por la editada, manteniendo el orden de la lista.
                const actualizadas = direcciones.map(d => d._id === idDireccion ? editada : d);

                const guardadas = await this.guardarDirecciones(req.cliente._id, actualizadas);
                res.status(200).json(new ResponseApi(0, 'Dirección modificada', { direcciones: guardadas }).toPrimitives());
            } catch (error) {
                console.log(`Error en DireccionesController.modificar: ${error.message}`);
                res.status(200).json(new ResponseApi(1, `Error al modificar la dirección: ${error.message}`, null).toPrimitives());
            }
        };
    }

    eliminar() {
        return async (req, res) => {
            try {
                const { idDireccion } = req.params;
                const direcciones = leerDirecciones(req.cliente);

                // Solo se puede borrar una dirección de ESTE cliente
                const borrada = direcciones.find(d => d._id === idDireccion);
                if (!borrada) throw new NotFoundError('Esa dirección no existe en tu cuenta');

                // Nos quedamos con todas MENOS la borrada
                const quedan = direcciones.filter(d => d._id !== idDireccion);

                // Si la borrada era la predeterminada y quedan otras de SU tipo -> la primera que quede pasa a serlo
                if (borrada.esPredeterminada) {
                    const otra = quedan.find(d => d.tipo === borrada.tipo);
                    if (otra) otra.esPredeterminada = true; // la primera que quede de ese tipo pasa a ser predeterminada
                }

                const guardadas = await this.guardarDirecciones(req.cliente._id, quedan);
                res.status(200).json(new ResponseApi(0, 'Dirección eliminada', { direcciones: guardadas }).toPrimitives());
            } catch (error) {
                console.log(`Error en DireccionesController.eliminar: ${error.message}`);
                res.status(200).json(new ResponseApi(1, `Error al eliminar la dirección: ${error.message}`, null).toPrimitives());
            }
        };
    }
}

module.exports = DireccionesController;
