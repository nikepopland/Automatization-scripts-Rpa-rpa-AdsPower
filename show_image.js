// Import the 'fs' module to read the image file
const fs = require('fs');

// Define the path to the image file
const imagePath = 'test.png';

// Read the image file into a Buffer
fs.readFile(imagePath, (err, data) => {
  if (err) {
    console.error('Failed to read the image file:', err);
    return;
  }

  // Convert the Buffer to a Base64 string
  const base64String = data.toString('base64');

  // Create a data URL with the Base64 string and the image's MIME type
  const dataUrl = `data:image/png;base64,${base64String}`;

  // Log the data URL to the console
  console.log(dataUrl);
});