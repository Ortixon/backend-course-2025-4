import { program } from 'commander';
import fs from 'fs';
import fsp from 'fs/promises';
import http from 'http';
import { URL } from 'url';
import { XMLBuilder } from 'fast-xml-parser';

program
  .requiredOption('-i, --input <file>', '(обовʼязковий параметр) шлях до файлу')
  .requiredOption('-h, --host <host>', '(обовʼязковий параметр) адреса сервера')
  .requiredOption('-p, --port <port>', '(обовʼязковий параметр) порт сервера')
  .parse(process.argv);

const options = program.opts();

const inputFilePath = options.input;
const host = options.host;
const port = parseInt(options.port, 10);

if (!fs.existsSync(inputFilePath)) {
  console.error('Cannot find input file');
  process.exit(1);
}

const server = http.createServer(async (req, res) => {
  try {
    const requestUrl = new URL(req.url, `http://${host}:${port}`);
    const params = requestUrl.searchParams;

    const showSurvived = params.get('survived') === 'true';
    const showAge = params.get('age') === 'true';
    const fileContent = await fsp.readFile(inputFilePath, 'utf8');
    const allPassengers = fileContent
      .split('\n')
      .filter(line => line.trim() !== '')
      .map(line => JSON.parse(line));

    let filteredPassengers = allPassengers;

    if (showSurvived) {
      filteredPassengers = filteredPassengers.filter(p => p.Survived === "1");
    }

    const processedData = filteredPassengers.map(p => {
      const passengerObject = {
        Name: p.Name,
      };

      if (showAge) {
        passengerObject.Age = p.Age;
      }

      passengerObject.Ticket = p.Ticket;
      return passengerObject;
    });

    const builder = new XMLBuilder({
      format: true, 
    });

    const xmlObject = {
      passengers: {
        passenger: processedData
      }
    };

    const xmlOutput = builder.build(xmlObject);

    res.writeHead(200, { 'Content-Type': 'application/xml' });
    res.end(xmlOutput);

  } catch (error) {
    console.error('Error processing request:', error);
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Internal Server Error');
  }
});


server.listen(port, host, () => {
  console.log(`Server running at http://${host}:${port}/`);
  console.log(`Reading data from ${inputFilePath}`);
});