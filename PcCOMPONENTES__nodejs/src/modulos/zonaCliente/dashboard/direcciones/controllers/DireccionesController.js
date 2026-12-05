const GeoApiService = require('./services/GeoApiService.js');
const ResponseApi = require('../../../../_shared_/models/ResponseAPI.js');
const { ValidationError, NotFoundError } = require('../../../../_shared_/models/errors.js');
const Direccion = require('../models/Direccion.js');
const { ObjectId } = require('mongodb');

// ---- Funciones auxiliares que solo usa este controlador ----

// Convierte las direcciones de Mongo en objetos Direccion para trabajar con ellas.
function leerDirecciones(cliente) {
    return (cliente.direcciones || []).map(d => Direccion.fromPrimitives(d));
}

// Comprueba que la población es de la provincia elegida (que no manden Madrid con un pueblo de Álava).
function comprobarProvinciaPoblacion(direccion) {
    if (direccion.poblacion.CPRO !== direccion.provincia.CPRO) {
        throw new ValidationError('La población no pertenece a la provincia elegida');
    }
}

// Regla de la predeterminada (la usan alta y modificar).
// elegida = la dirección que se está guardando, otras = el resto de direcciones del cliente.
// - Si la elegida es predeterminada, se lo quito a las demás de su mismo tipo (envío o facturación).
// - Si no lo es pero no queda ninguna predeterminada de su tipo (por ejemplo si es la primera), pasa a serlo ella.
// Así siempre hay una sola predeterminada de cada tipo.
function aplicarPredeterminada(otras, elegida) {
    const delMismoTipo = otras.filter(d => d.tipo === elegida.tipo);
    if (elegida.esPredeterminada) {
        delMismoTipo.forEach(d => { d.esPredeterminada = false; });
    } else if (!delMismoTipo.some(d => d.esPredeterminada)) {
        elegida.esPredeterminada = true;
    }
}

// Controlador de las direcciones del cliente.
// Va separado del AuthController, que solo se encarga de la autenticación.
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
                // Paso los modelos a objetos normales antes de mandarlos a React
                res.status(200).json(new ResponseApi(0, 'Provincias obtenidas', { provincias: provincias.map(p => p.toPrimitives()) }).toPrimitives());
            } catch (error) {
                console.log(`Error en DireccionesController.getProvincias: ${error.message}`);
                // Status 200 con codigo 1, igual que en el AuthController. El 401 lo dejo solo para cuando la sesión no vale.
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
                // Si no llega la provincia no llamo a la geoApi, no hace falta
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

    // Guarda en Mongo el array completo que ha montado el servidor y lo devuelve como objetos normales
    // para que React actualice la lista. Nunca se guarda un array que venga de React.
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
                // Si React manda un _id no lo uso, el _id de una dirección nueva lo pone el servidor.
                const datos = req.body?.direccion ?? {};
                const nueva = new Direccion({ ...datos, _id: new ObjectId().toString() }); // lanza ValidationError si falta algo
                comprobarProvinciaPoblacion(nueva);

                // Parto de las direcciones que tiene este cliente en la BD (req.cliente lo deja verificarAccessToken).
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

                // Solo se puede modificar una dirección de este cliente.
                const actual = direcciones.find(d => d._id === idDireccion);
                if (!actual) throw new NotFoundError('Esa dirección no existe en tu cuenta');

                // El _id y el tipo no se pueden cambiar, así que los cojo de la dirección que ya había.
                const datos = req.body?.direccion ?? {};
                const editada = new Direccion({ ...datos, _id: actual._id, tipo: actual.tipo });
                comprobarProvinciaPoblacion(editada);

                const otras = direcciones.filter(d => d._id !== idDireccion);
                aplicarPredeterminada(otras, editada);
                // Cambio la antigua por la editada sin cambiar el orden de la lista.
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

                // Solo se puede borrar una dirección de este cliente
                const borrada = direcciones.find(d => d._id === idDireccion);
                if (!borrada) throw new NotFoundError('Esa dirección no existe en tu cuenta');

                // Me quedo con todas menos la borrada
                const quedan = direcciones.filter(d => d._id !== idDireccion);

                // Si la borrada era la predeterminada y quedan otras de su tipo, la primera que quede pasa a serlo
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
