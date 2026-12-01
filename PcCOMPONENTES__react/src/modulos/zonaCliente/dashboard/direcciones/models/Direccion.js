import Provincia from './Provincia.js';
import Poblacion from './Poblacion.js';
import { ValidationError } from '../../../../_shared_/models/errors.js';

// MISMA clase que en Node (solo cambian import/export): si cambias algo aquí, cámbialo allí.

// Valores permitidos. Si llega otra cosa, la dirección no es válida.
const TIPOS = ['envio', 'facturacion'];
const TIPOS_CLIENTE = ['particular', 'autonomo', 'empresa'];

// Pasa cualquier cosa a texto limpio ('' si viene null o undefined).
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
        // El tipo de cliente solo tiene sentido en facturación; en envío lo dejamos vacío
        // para que no se cuele basura aunque el cliente lo mande.
        this.tipoCliente = this.tipo === 'facturacion' ? texto(tipoCliente).toLowerCase() : '';
        this.nombre = texto(nombre);
        this.apellidos = texto(apellidos);
        this.empresa = texto(empresa);
        this.nifCif = texto(nifCif).toUpperCase();
        this.telefono = texto(telefono);
        this.direccion = texto(direccion);
        this.datosAdicionales = texto(datosAdicionales);
        // Provincia y población son objetos de su propio modelo, no texto suelto.
        this.provincia = new Provincia(provincia ?? {});
        this.poblacion = new Poblacion(poblacion ?? {});
        this.cp = texto(cp);
        this.pais = texto(pais);
        // Solo es predeterminada si llega exactamente true (un "false" en texto contaría como verdadero con Boolean()).
        this.esPredeterminada = esPredeterminada === true;

        // Si falta algo obligatorio, no dejamos crear la dirección.
        const faltan = Direccion.camposQueFaltan(this);
        if (faltan.length > 0) {
            throw new ValidationError('Faltan campos obligatorios: ' + faltan.join(', '));
        }
    }

    // Devuelve la lista de campos obligatorios que están vacíos ([] = todo correcto).
    // Es static para poder usarla SIN crear el objeto: React la usa con los datos del
    // formulario para habilitar el botón Guardar, y el constructor la usa para lanzar el error.
    // Así la regla está escrita en un solo sitio.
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
            // Empresa: razón social + CIF. Particular / autónomo: nombre, apellidos + NIF.
            if (tipoCliente === 'empresa') {
                if (vacio(datos.empresa)) faltan.push('empresa');
            } else {
                if (vacio(datos.nombre)) faltan.push('nombre');
                if (vacio(datos.apellidos)) faltan.push('apellidos');
            }
            if (vacio(datos.nifCif)) faltan.push('nifCif');
        } else {
            // Envío: solo hace falta saber a quién se entrega.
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
            // Los submodelos también se convierten a objeto plano para guardarlos en Mongo.
            provincia: this.provincia.toPrimitives(),
            poblacion: this.poblacion.toPrimitives(),
            cp: this.cp,
            pais: this.pais,
            esPredeterminada: this.esPredeterminada
        };
    }
}

export default Direccion;
