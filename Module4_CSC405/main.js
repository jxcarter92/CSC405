
const canvas = document.getElementById('glCanvas');
const gl = canvas.getContext('webgl');

 const vertexShaderSource = `
    attribute vec4 a_position; // receives XYZ position per vertex from the position buffer
    attribute vec4 a_color; // receives RGBA color per vertex from the color buffer
    varying vec4 v_color; // messenger variable that passes color to the fragment shader
    uniform mat4 u_matrix; // transformation matrix sent from JS - drives the rotation

    void main(){
        gl_Position = u_matrix * a_position; // multiply position by rotation matrix to place vertex in 3D space
        v_color = a_color;  // hand color off to the fragment shader via varying
 }

 `;

const fragmentShaderSource = `
    precision mediump float;
    varying vec4 v_color;
    uniform int u_useFlat; // flag: 0 = use vertex color, 1 = use flat black for wireframe

    void main() {
        if (u_useFlat == 1) {
            gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);// flat black for wireframe edges
        } else {
            gl_FragColor = v_color;
        }
    }
`;

// GEOMETRY DATA
// Defines the 8 corners of the cube in 3D space (X, Y, Z).
// Vertices range from -1 to 1 on each axis.

 const positions = new Float32Array([
    //front face
    -1, -1,  1,
     1, -1,  1,
     1,  1,  1,
    -1,  1,  1,
    // Back face
    -1, -1, -1,
     1, -1, -1,
     1,  1, -1,
    -1,  1, -1,
 ]);

// Instead of repeating vertices, we reference them by number.
// Each face is split into 2 triangles (6 faces x 2 = 12 triangles x 3 = 36 indices)

 const indices = new Uint16Array([
    0, 1, 2,    0, 2, 3,  // Front face
    4, 5, 6,    4, 6, 7,  // Back face
    0, 4, 7,    0, 7, 3,  // Left face
    1, 5, 6,    1, 6, 2,  // Right face
    3, 2, 6,    3, 6, 7,  // Top face
    0, 1, 5,    0, 5, 4,  // Bottom face
]);

// One RGBA color per corner. WebGL automatically interpolates
// colors between corners giving us the gradient effect.

const colors = new Float32Array([
    1.0, 0.0, 0.0, 1.0,  // corner 0 - red
    0.0, 1.0, 0.0, 1.0,  // corner 1 - green
    0.0, 0.0, 1.0, 1.0,  // corner 2 - blue
    1.0, 1.0, 0.0, 1.0,  // corner 3 - yellow
    1.0, 0.0, 1.0, 1.0,  // corner 4 - magenta
    0.0, 1.0, 1.0, 1.0,  // corner 5 - cyan
    1.0, 0.5, 0.0, 1.0,  // corner 6 - orange
    1.0, 1.0, 1.0, 1.0,  // corner 7 - white
]);

// Defines the 12 edges of the cube as pairs of corner numbers.
// Used for the wireframe draw call with gl.LINES.

const edgeIndices = new Uint16Array([
    0, 1,  1, 2,  2, 3,  3, 0,  // Front face edges
    4, 5,  5, 6,  6, 7,  7, 4,  // Back face edges
    0, 4,  1, 5,  2, 6,  3, 7,  // Connecting edges
]);

// Create, source, and compile both shaders.
// Then attach them to a program and link it for GPU use.

const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vertexShader, vertexShaderSource);
    gl.compileShader(vertexShader);

const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fragmentShader, fragmentShaderSource);
    gl.compileShader(fragmentShader);

const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    gl.useProgram(program);//

// Buffers send data from JavaScript to the GPU.
// Each buffer follows the same 3 step pattern:
// createBuffer → bindBuffer → bufferData
// Then we wire up the attribute so the shader knows how to read it.

// Position buffer - sends the 8 corner coordinates to the GPU
const positionBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

// Tell the vertex shader how to read position data (3 values per vertex: X, Y, Z)
const positionLocation = gl.getAttribLocation(program, 'a_position');
gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 0, 0);
gl.enableVertexAttribArray(positionLocation);

// Color buffer - sends one RGBA color per corner to the GPU
const colorBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
gl.bufferData(gl.ARRAY_BUFFER, colors, gl.STATIC_DRAW);

// Tell the vertex shader how to read color data (4 values per vertex: R, G, B, A)
const colorLocation = gl.getAttribLocation(program, 'a_color');
gl.vertexAttribPointer(colorLocation, 4, gl.FLOAT, false, 0, 0);
gl.enableVertexAttribArray(colorLocation);

// Index buffer - tells WebGL how to connect corners into triangles
// Uses ELEMENT_ARRAY_BUFFER instead of ARRAY_BUFFER because it's a map not vertex data
const indexBuffer = gl.createBuffer();
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

// Edge buffer - same idea but for wireframe lines instead of filled triangles
const edgeBuffer = gl.createBuffer();
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, edgeBuffer);
gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, edgeIndices, gl.STATIC_DRAW);

// Set the background color to white (R, G, B, A)
gl.clearColor(1.0, 1.0, 1.0, 1.0);

// Get the flat color uniform location once outside the loop for efficiency
const flatLocation = gl.getUniformLocation(program, 'u_useFlat');

let angle = 0;// tracks current rotation angle, increases every frame

function render() {
    angle += 0.01;

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // Calculate cos and sin of current angle for the rotation matrix
    const c = Math.cos(angle);
    const s = Math.sin(angle);

    const matrix = [
        c * 0.5,  0, s * 0.5, 0,
        0,        0.5, 0,     0,
       -s * 0.5,  0, c * 0.5, 0,
        0,        0,  0,      1
    ];

     // Send the rotation matrix to the vertex shader as a uniform
    const matrixLocation = gl.getUniformLocation(program, 'u_matrix');
    gl.uniformMatrix4fv(matrixLocation, false, matrix);

    // Draw the colored faces using triangle indices
    // u_useFlat = 0 means use vertex colors (not flat black)
    gl.uniform1i(flatLocation, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0);

    // Draw the wireframe edges in flat black on top of the faces
    // u_useFlat = 1 means override color with black
    gl.uniform1i(flatLocation, 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, edgeBuffer);
    gl.drawElements(gl.LINES, 24, gl.UNSIGNED_SHORT, 0);

    // Schedule the next frame - this is what creates the continuous loop
    requestAnimationFrame(render);
}

// Enable depth testing so 3D faces render in the correct order
gl.enable(gl.DEPTH_TEST);

// Kick off the render loop for the first time
render();