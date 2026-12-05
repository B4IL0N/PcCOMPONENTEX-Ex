import Provincia from './Provincia.js';
import Poblacion from './Poblacion.js';
import { ValidationError } from '../../../../_shared_/models/errors.js';

// Es la misma clase que en Node (solo cambia el import/export). Si cambio algo aquí hay que cambiarlo también allí.

// Los únicos valores que se aceptan para tipo y tipoCliente
const TIPOS = ['envio', 'facturacion'];
const TIPOS_CLIENTE = ['particular', 'autonomo', 'empresa'];

// Para pasar todo a texto sin espacios (si viene null o undefined se queda en '')
const texto = (valor) => String(valor ?? '').trim();
const vacio = (valor) => texto(valor) === '';

class Direccion {
    constructor({
        _id = '',
        tipo = '',
        tipoCliente = '',
        nombre = '',
        apellidos = '',
        empresa = '',
        nifCif = '',
        telefono = '',
        direccion = '',
        datosAdicionales = '',
        provincia = {},
        poblacion = {},
        cp = '',
        pais = '',
        esPredeterminada = false
    } = {}) {
        this._id = texto(_id);
        this.tipo = texto(tipo).toLowerCase();
        // tipoCliente solo se usa en facturación, en envío lo dejo vacío
        // aunque el cliente mande algo
        this.tipoCliente = this.tipo === 'facturacion' ? texto(tipoCliente).toLowerCase() : '';
        this.nombre = texto(nombre);
        this.apellidos = texto(apellidos);
        this.empresa = texto(empresa);
        this.nifCif = texto(nifCif).toUpperCase();
        this.telefono = texto(telefono);
        this.direccion = texto(direccion);
        this.datosAdicionales = texto(datosAdicionales);
        // provincia y poblacion son objetos con su propio modelo
        this.provincia = new Provincia(provincia ?? {});
        this.poblacion = new Poblacion(poblacion ?? {});
        this.cp = texto(cp);
        this.pais = texto(pais);
        // Solo es true si llega true de verdad (con Boolean() el texto "false" daría true)
        this.esPredeterminada = esPredeterminada === true;

        // Si falta algún campo obligatorio no se crea la dirección
        const faltan = Direccion.camposQueFaltan(this);
        if (faltan.length > 0) {
            throw new ValidationError('Faltan campos obligatorios: ' + faltan.join(', '));
        }
    }

    // Devuelve los campos obligatorios que faltan (si devuelve [] está todo bien).
    // Es static para poder usarla sin crear la dirección. React la usa con el formulario
    // para activar el botón Guardar, y el constructor la usa para lanzar el error.
    // Así la regla solo está escrita una vez.
    static camposQueFaltan(datos = {}) {
        const faltan = [];
        const tipo = texto(datos.tipo).toLowerCase();
        const tipoCliente = texto(datos.tipoCliente).toLowerCase();

        if (!TIPOS.includes(tipo)) faltan.push('tipo');

        // Campos comunes a cualquier dirección
        if (vacio(datos.telefono)) faltan.push('telefono');
        if (vacio(datos.direccion)) faltan.push('direccion');
        if (vacio(datos.datosAdicionales)) faltan.push('datosAdicionales');
        if (vacio(datos.provincia?.CPRO)) faltan.push('provincia');
        if (vacio(datos.poblacion?.CMUM)) faltan.push('poblacion');
        if (vacio(datos.cp)) faltan.push('cp');
        if (vacio(datos.pais)) faltan.push('pais');

        if (tipo === 'facturacion') {
            if (!TIPOS_CLIENTE.includes(tipoCliente)) faltan.push('tipoCliente');
            // Empresa: nombre de la empresa y CIF. Particular o autónomo: nombre, apellidos y NIF.
            if (tipoCliente === 'empresa') {
                if (vacio(datos.empresa)) faltan.push('empresa');
            } else {
                if (vacio(datos.nombre)) faltan.push('nombre');
                if (vacio(datos.apellidos)) faltan.push('apellidos');
            }
            if (vacio(datos.nifCif)) faltan.push('nifCif');
        } else {
            // En envío solo hace falta nombre y apellidos
            if (vacio(datos.nombre)) faltan.push('nombre');
            if (vacio(datos.apellidos)) faltan.push('apellidos');
        }

        return faltan;
    }

    static fromPrimitives(datos = {}) {
        return new Direccion(datos);
    }

    toPrimitives() {
        return {
            _id: this._id,
            tipo: this.tipo,
            tipoCliente: this.tipoCliente,
            nombre: this.nombre,
            apellidos: this.apellidos,
            empresa: this.empresa,
            nifCif: this.nifCif,
            telefono: this.telefono,
            direccion: this.direccion,
            datosAdicionales: this.datosAdicionales,
            // provincia y poblacion también se pasan a objeto normal para guardarlos en Mongo
            provincia: this.provincia.toPrimitives(),
            poblacion: this.poblacion.toPrimitives(),
            cp: this.cp,
            pais: this.pais,
            esPredeterminada: this.esPredeterminada
        };
    }
}

export default Direccion;
