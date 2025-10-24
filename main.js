// main.js (виправлена версія)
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
  process.exit(1); // Вихід з програми з кодом помилки
}

const server = http.createServer(async (req, res) => {
  try {
    // 1. Парсинг URL та query-параметрів
    const requestUrl = new URL(req.url, `http://${host}:${port}`);
    const params = requestUrl.searchParams;

    const showSurvived = params.get('survived') === 'true';
    const showAge = params.get('age') === 'true';

    // 2. Читання JSON файлу (асинхронно, як вимагає завдання)
    const fileContent = await fsp.readFile(inputFilePath, 'utf8');
    const allPassengers = fileContent
      .split('\n') // 1. Розділяємо весь файл на окремі рядки
      .filter(line => line.trim() !== '') // 2. Видаляємо можливі порожні рядки
      .map(line => JSON.parse(line)); // 3. Парсимо КОЖЕН рядок окремо

    // 3. Аналіз вмісту: фільтрація
    let filteredPassengers = allPassengers;

    if (showSurvived) {
      // 
      // ▼▼▼ ОСЬ ЦЕ ВИПРАВЛЕННЯ ▼▼▼
      //
      // Ми шукаємо рядок "1", оскільки у вашому JSON це не число
      filteredPassengers = filteredPassengers.filter(p => p.Survived === "1");
    }

    // 4. Аналіз вмісту: формування об'єктів для XML
    const processedData = filteredPassengers.map(p => {
      const passengerObject = {
        Name: p.Name,
      };

      // Додаємо вік, лише якщо є параметр ?age=true
      if (showAge) {
        passengerObject.Age = p.Age;
      }

      passengerObject.Ticket = p.Ticket;
      return passengerObject;
    });

    // 5. Формування XML за допомогою fast-xml-parser
    const builder = new XMLBuilder({
      format: true, // Робить XML читабельним (з відступами)
    });

    // Створюємо кореневий елемент <passengers>, 
    // всередині якого буде масив елементів <passenger>
    const xmlObject = {
      passengers: {
        passenger: processedData
      }
    };

    const xmlOutput = builder.build(xmlObject);

    // 6. Надсилання XML у відповідь
    res.writeHead(200, { 'Content-Type': 'application/xml' });
    res.end(xmlOutput);

  } catch (error) {
    console.error('Error processing request:', error);
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Internal Server Error');
  }
});

// Запуск сервера на хості та порті, вказаних в аргументах
server.listen(port, host, () => {
  console.log(`Server running at http://${host}:${port}/`);
  console.log(`Reading data from ${inputFilePath}`);
});