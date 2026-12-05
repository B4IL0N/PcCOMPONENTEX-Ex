import './MiniDireccion.css';
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content'

// Para enseñar 'Autónomo' en vez de 'autonomo', que es como se guarda en la BD
const NOMBRE_TIPO_CLIENTE = { particular: 'Particular', autonomo: 'Autónomo', empresa: 'Empresa' };

function MiniDireccion({ direccion, onModificar, onEliminar }) {

    function btnEliminarClick() {
        const MySwal = withReactContent(Swal);
        MySwal.fire({
            title: 'Eliminar datos de facturacion/envio',
            text: "¿Seguro que desesas eliminar los datos de facturacion/envio? Esta accion no se puede deshacer.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ff6a00',
            cancelButtonColor: '#000',
            confirmButtonText: 'Eliminar',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) onEliminar(direccion._id);
        });
    }

    return (
        <div className='card m-4'>
            <div className='card-body'>
                <div className="container">
                    <div className="row">
                        <div className="col-9">
                            <div className='d-flex flex-column justify-content-between mb-2'>
                                {/* Badge solo si es la predeterminada. align-self-start es para que no ocupe todo el ancho */}
                                {direccion.esPredeterminada && (
                                    <span className='badge badge-predeterminada align-self-start'>Predeterminada</span>
                                )}
                                <p className='card-text mt-2'>
                                    <strong>{direccion.tipoCliente === 'empresa' ? direccion.empresa : `${direccion.nombre} ${direccion.apellidos}`}</strong>
                                </p>
                                {/* Solo en facturación: tipo de cliente y NIF o CIF (CIF si es empresa) */}
                                {direccion.tipo === 'facturacion' && (
                                    <p className='card-text'>
                                        {NOMBRE_TIPO_CLIENTE[direccion.tipoCliente]} · {direccion.tipoCliente === 'empresa' ? 'CIF' : 'NIF'}: {direccion.nifCif}
                                    </p>
                                )}
                                <p className='card-text'>
                                    {direccion.direccion}, {direccion.datosAdicionales}<br />
                                    {direccion.cp} {direccion.poblacion.DMUN50} - {direccion.provincia.PRO}, {direccion.pais}
                                </p>
                            </div>
                        </div>

                        <div className="col-3">
                            <div className='d-flex justify-content-end gap-2'>
                                <button className='btn btn-outline-secondary btn-sm me-2' onClick={ btnEliminarClick}>Eliminar</button>
                                <button className='btn btn-outline-secondary btn-sm' onClick={() => onModificar(direccion)}>Modificar</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
 

export default MiniDireccion;
