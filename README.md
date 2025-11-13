# Atelier de Partituras (Programa Zury)

Generador de partituras sencillo y calido que hereda la misma paleta rosa/vino utilizada en otras apps de Programa Zury. Incluye controles guiados para que cualquier persona pueda anotar ideas rapidamente sin aprender notacion avanzada.

## Como usarlo

1. Abre `index.html` en tu navegador (doble clic es suficiente, no se necesita servidor).
2. Ajusta instrumento, clave, tonalidad y compas desde el panel izquierdo.
3. Define la nota activa (altura, alteracion, octava) y selecciona la figura directa desde la paleta de notas o silencios.
4. Pulsa **Agregar nota** para que aparezca en el compas actual o usa **Duplicar compas** para acelerar arreglos repetitivos. El boton **Reproducir bosquejo** te deja escuchar el resultado.
5. Cambia entre tema claro/oscuro desde la cabecera para trabajar comodo sin importar la luz ambiente.
6. El panel derecho resume en texto cada compas y puedes descargar la partitura como SVG cuando estes conforme.

## Funciones extra

- Paleta visual con todas las figuras basicas (notas y silencios de redonda a fusa) que se colocan en el pentagrama con un clic.
- Duplicado rapido del ultimo compas para arreglos ciclicos.
- Reproduccion sintetizada del bosquejo usando Web Audio, ideal para validar intervalos sin salir de la app.
- Interruptor de tema claro/oscuro con persistencia local para que la apariencia acompañe tu flujo.

## Tecnologia

- HTML/CSS/JS puro.
- VexFlow incluido localmente (`libs/vexflow.js`) para evitar errores si no hay conexion.
- Paleta Nexus reutilizada (`#fff7f9`, `#fbb6ce`, `#f472b6`, `#7a3d53`, `#6b4557`, `#b91c1c`) para mantener coherencia visual con las demas herramientas.

## Personalizacion

Puedes extender `app.js` para soportar nuevos instrumentos o exportar a otros formatos. Las notas se almacenan en el objeto `state.measures`, asi que es sencillo serializar o cargar arreglos personalizados si lo necesitas.
