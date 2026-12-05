import './ModalDirecciones.css';
import Spinner from '../../../../../_shared_/views/Spinner.jsx';
import ErrorMessage from '../../../../../_shared_/views/ErrorMessage.jsx';
import { useModalDireccion } from '../../controllers/hooks/ModalDireccion.Hook.js';

// Opciones del tipo de cliente (solo en facturación). value es lo que se guarda y label lo que se ve.
const TIPOS_CLIENTE = [
    { value: 'particular', label: 'Particular' },
    { value: 'autonomo', label: 'Autónomo' },
    { value: 'empresa', label: 'Empresa' }
];

// Vista: solo pinta. El estado del formulario y las funciones vienen de useModalDireccion.
// Props: tipo ('envio' o 'facturacion'), direccion (null si es alta), onGuardado (cerrar el modal)
// y ref (el div del modal, para que el hook lo abra y lo cierre con Bootstrap).
export default function ModalDirecciones({ tipo, direccion, onGuardado, ref }) {
    const {
        form, provincias, poblaciones, isLoading, error, formValido,
        cambiarCampo, elegirProvincia, elegirPoblacion, guardar
    } = useModalDireccion({ tipo, direccion, onGuardado });

    const esFacturacion = tipo === 'facturacion';
    const esEmpresa = esFacturacion && form.tipoCliente === 'empresa';
    const titulo = `${direccion ? 'Editar' : 'Añadir'} ${esFacturacion ? 'datos de facturación' : 'dirección de envío'}`;

    return (
        <div ref={ref} className='modal fade' id='modalDirecciones' data-bs-backdrop='static' data-bs-keyboard='false' tabIndex='-1' aria-labelledby='modalDireccionesLabel' aria-hidden='true'>
            <div className="modal-dialog modal-dialog-centered modal-lg">
                <div className="modal-content">
                    <div className='modal-header'>
                        <h2 className='modal-title fs-5' id='modalDireccionesLabel'>{titulo}</h2>
                        <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div className='modal-body'>
                        <div className='container'>
                            {isLoading && <Spinner />}
                            {error && <ErrorMessage message={error} />}

                            { /* Esta fila solo sale en facturación:
                                 - Particular o Autónomo: nombre + apellidos + NIF
                                 - Empresa: nombre de la empresa + CIF */ }
                            {esFacturacion && (
                                <div className='row mt-3 mb-3'>
                                    <div className='col-12'>
                                        {
                                            TIPOS_CLIENTE.map(({ value, label }) => (
                                                <div key={value} className="form-check form-check-inline">
                                                    <input className="form-check-input" type="radio" name="tipoCliente" id={`tipoCliente-${value}`} value={value}
                                                        checked={form.tipoCliente === value}
                                                        onChange={e => cambiarCampo('tipoCliente', e.target.value)} />
                                                    <label className="form-check-label" htmlFor={`tipoCliente-${value}`}>{label}</label>
                                                </div>
                                            ))
                                        }
                                    </div>
                                </div>
                            )}

                            {!esEmpresa && (
                                <div className='row'>
                                    <div className='col-md-6'>
                                        <div className="mb-3">
                                            <label htmlFor="nombre" className="form-label">Nombre<em> *</em></label>
                                            <input type="text" className="form-control" id="nombre" value={form.nombre} onChange={e => cambiarCampo('nombre', e.target.value)} />
                                        </div>
                                    </div>
                                    <div className='col-md-6'>
                                        <div className="mb-3">
                                            <label htmlFor="apellidos" className="form-label">Apellidos<em> *</em></label>
                                            <input type="text" className="form-control" id="apellidos" value={form.apellidos} onChange={e => cambiarCampo('apellidos', e.target.value)} />
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className='row'>
                                <div className='col-md-12'>
                                    <div className="mb-3">
                                        {/* Es opcional, menos en facturación de empresa */}
                                        <label htmlFor="empresa" className="form-label">Empresa{esEmpresa && <em> *</em>}</label>
                                        <input type="text" className="form-control" id="empresa" value={form.empresa} onChange={e => cambiarCampo('empresa', e.target.value)} />
                                    </div>
                                </div>
                            </div>

                            <div className='row'>
                                {esFacturacion && (
                                    <div className='col-md-6'>
                                        <div className="mb-3">
                                            <label htmlFor="nifcif" className="form-label">{esEmpresa ? 'CIF' : 'NIF'}<em> *</em></label>
                                            <input type="text" className="form-control" id="nifcif" value={form.nifCif} onChange={e => cambiarCampo('nifCif', e.target.value)} />
                                        </div>
                                    </div>
                                )}
                                <div className='col-md-6'>
                                    <div className="mb-3">
                                        <label htmlFor="telefono" className="form-label">Telefono<em> *</em></label>
                                        <input type="text" className="form-control" id="telefono" value={form.telefono} onChange={e => cambiarCampo('telefono', e.target.value)} />
                                    </div>
                                </div>
                            </div>

                            <div className='row'>
                                <div className='col-md-12'>
                                    <div className="mb-3">
                                        <label htmlFor="direccionNumero" className="form-label">Direccion  y número<em> *</em></label>
                                        <input type="text" className="form-control" id="direccionNumero" value={form.direccion} onChange={e => cambiarCampo('direccion', e.target.value)} />
                                    </div>
                                </div>
                            </div>
                            <div className='row'>
                                <div className='col-md-12'>
                                    <div className="mb-3">
                                        <label htmlFor="datosAdicionales" className="form-label">Datos adicionales (piso, puerta, escalera...)<em> *</em></label>
                                        <input type="text" className="form-control" id="datosAdicionales" value={form.datosAdicionales} onChange={e => cambiarCampo('datosAdicionales', e.target.value)} />
                                    </div>
                                </div>
                            </div>

                            <div className='row'>
                                <div className='col-md-6'>
                                    <div className="mb-3">
                                        <label htmlFor="provincia" className="form-label">Provincia:<em> *</em></label>
                                        <select className="form-select" id="provincia" value={form.provincia.CPRO} onChange={e => elegirProvincia(e.target.value)}>
                                            <option value="">Selecciona una provincia</option>
                                            {provincias.map(p => <option key={p.CPRO} value={p.CPRO}>{p.PRO}</option>)}
                                        </select>
                                    </div>
                                </div>

                                <div className='col-md-6'>
                                    <div className="mb-3">
                                        <label htmlFor="municipio" className="form-label">Población:<em> *</em></label>
                                        {/* value y key = CPRO-CMUM porque el CMUM se repite en otras provincias */}
                                        <select className="form-select" id="municipio" disabled={!form.provincia.CPRO}
                                            value={form.poblacion.CMUM ? `${form.poblacion.CPRO}-${form.poblacion.CMUM}` : ''}
                                            onChange={e => elegirPoblacion(e.target.value)}>
                                            <option value="">Selecciona una población</option>
                                            {poblaciones.map(p => <option key={`${p.CPRO}-${p.CMUM}`} value={`${p.CPRO}-${p.CMUM}`}>{p.DMUN50}</option>)}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className='row'>
                                <div className='col-md-6'>
                                    <div className="mb-3">
                                        <label htmlFor="cp" className="form-label">Codigo Postal<em> *</em></label>
                                        <input type="text" className="form-control" id="cp" value={form.cp} onChange={e => cambiarCampo('cp', e.target.value)} />
                                    </div>
                                </div>
                                <div className='col-md-6'>
                                    <div className="mb-3">
                                        <label htmlFor="pais" className="form-label">Pais<em> *</em></label>
                                        <input type="text" className="form-control" id="pais" value={form.pais} onChange={e => cambiarCampo('pais', e.target.value)} />
                                    </div>
                                </div>
                            </div>

                            <div className='row'>
                                <div className='col-md-12'>
                                    <div className="form-check form-check-inline">
                                        <input className="form-check-input" type="checkbox" id="checkEnvio" style={{ opacity: 1, display: 'flex', alignItems: 'center' }}
                                            checked={form.esPredeterminada} onChange={e => cambiarCampo('esPredeterminada', e.target.checked)} />
                                        <label className="form-check-label" htmlFor="checkEnvio">
                                            Marcar como predeterminada (para futuras compras)
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div className='row mt-4'>
                                <div className='col-md-12 d-flex justify-content-end mb-4'>
                                    <button type="button" className="btn btn-outline-secondary me-2" data-bs-dismiss="modal">Cancelar</button>
                                    {/* Sin data-bs-dismiss: el modal solo se cierra si Node guarda bien (lo cierra el hook).
                                        Está desactivado hasta que esté todo lo obligatorio relleno (formValido). */}
                                    <button type="button" className="btn pccomponentes-primary" disabled={!formValido || isLoading} onClick={guardar}>Guardar</button>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
