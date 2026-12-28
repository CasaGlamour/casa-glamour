# Ficha de marca: Casa Glamour

## Datos fijos
- Nombre: Casa Glamour. Descriptor del logo: Estética.
- Dirección: Rambla de Sant Domènec, 10, bajos, 08500 Vic (Barcelona).
- Teléfono y WhatsApp: 623 15 66 75.
- Horario: lunes a viernes de 9:00 a 19:00, sábado de 10:00 a 14:00, domingo cerrado.
- Equipo: Silvia (dueña), Maritza (manicurista), Jessica.
- Precios: solo en `src/data.mjs`. No los escribas a mano en ningún otro sitio.
- Dato pendiente: `[DATO]`. Nunca se inventa.

## Tono
- Tuteo. Frases cortas. Se explica qué se hace y cuánto cuesta.
- Un punto de humor en errores y esperas, nunca en precios ni en salud.
- El botón dice lo que pasa: «Pedir cita por WhatsApp», no «Enviar».

## Palabras que no usamos
- experta en belleza integral, experiencia única, mimarte, tu mejor versión, resultados garantizados
- permanente para la micropigmentación, indoloro, sin riesgos

## Logo
- Tiara y rótulo oficiales, vectorizados en `src/logo.mjs`. No se redibujan ni se sustituyen.
- En oro sobre verde musgo o verde botella. Sobre fondo claro, dentro de una pieza oscura.

## Sistema de diseño (variables en `src/style.css`)
| Token | Valor | Origen y uso |
|---|---|---|
| `--musgo` | #0b2b1d | Hojas del rótulo. Fondo principal |
| `--botella` | #04100a | Cabecera, pie, pupila |
| `--oro` | #e2c068 | Logo y foco |
| `--leche` | #f6d0ca | Uña natural. Mirada y equipo |
| `--pared` | #fdf0ee | Pared del salón. Carta y tablas |
| `--vino` | #3a0d18 | Texto sobre claro |
| `--laca` | #c9246d | Botones. Cambia con el color que elige la visita |

- Títulos: Kalnia variable (peso 100 a 700, ancho 100 a 125). Texto: Albert Sans.
- Espacio: `--gut` para márgenes laterales, `--sec` entre secciones.
- Botón: base plana y punta redonda, como una uña. Variantes `.btn`, `.btn.ghost`, `.btn.small`, `.add`.
- Contenedores: arco de puerta (`.arch`, `.ticket`) y uña (`.nail`). Sin tarjetas grises con sombra.
