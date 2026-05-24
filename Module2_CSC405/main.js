const canvas = document.getElementById('glCanvas');
const gl = canvas.getContext('webgl');

//attributes: 
// gl_PointSize: How big each point is. 4.0 make the dots really big/ 2.0 is perfect for the model. 
// gl_Position: places the point in clip space (x, y, z, w)
const vertexShaderSource = `attribute vec2 a_position;
void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
    gl_PointSize = 2.0;
}`;
//attributes: 
// gl_FragColor: sets color of the dots vec4(1.0, 0.0, 0.0, 1.0) = red vec4(0.0, 0.0, 0.0, 1.0) = black
const fragmentShaderSource = `void main() {
    gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0);
}`;
const points = [];// flat array of x,y pairs sent to the GPU

function generateGasket(){//handkes the math — calculates where each point goes- Uses the random midpoint algorithm: pick a random vertex, find the midpoint between current point and that vertex, repeat
    const verticles = [[-1,-1],[1,-1],[0,1]];
    const p = [0,0]; // starting point (inside the triangle)
    
    for(let i = 0; i < 5000; i++){ // controls how many dots to display. 5000 gives great detail to the design while 500 gives you a vague picture. 
        let randomIndex = Math.floor(Math.random() * 3);// pick random vertex (0, 1, or 2)
        let chooseIndex = verticles[randomIndex];
        // midpoint formula: halfway between current point and chosen vertex
        let midpoint = [(p[0] + chooseIndex[0]) / 2, (p[1] + chooseIndex[1]) / 2];
        points.push(midpoint[0]); //store x
        points.push(midpoint[1]); //store y
        p[0] = midpoint[0];  // new current point becomes this midpoint
        p[1] = midpoint[1];
    }
} 

function initWebGL(){
    generateGasket(); // calculate all 5000 points first
    //compile and link both shaders into one GPU program 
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
    gl.useProgram(program);// activate this shader program on the GPU

     //send data to the GPU: create a buffer and upload the point coordinates
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);

    const position = gl.getAttribLocation(program, 'a_position');
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(position);
    
     // clear the canvas then draw all points 
    gl.clearColor(1.0, 1.0, 1.0, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // primitive type gl.POINTS tells the GPU to render each vertex as a dot
    // points.length / 2 because each point has 2 values (x and y) in the array
    gl.drawArrays(gl.POINTS, 0, points.length / 2);//tells the GPU what kind of shape to make from those coordinates.
}


initWebGL();
