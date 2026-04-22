// Flytta output från addDropdown eller addToPage/addMdToPage till ett specifikt element
// vi använder detta för att flytta in dropdowns etc i en Bootstrap row/col-struktur
// för charts/diagram använder vi att vi kan sätta ett element att skapa diagremmet 
// i, istället, via egenskapen element
function moveLastOutputToHolder(selector) {
  const elementToMove = [...document.querySelectorAll('main>*')].pop();
  document.querySelector(selector).append(elementToMove);
}

const medianAge = 28.5;
const averageIncome = 35000;
const percentageHouseowners = 28;

const medianAgeFormatted =
  new Intl.NumberFormat('sv-SE').format(medianAge);

const averageIncomeFormatted =
  new Intl.NumberFormat('sv-SE', {
    style: 'currency',
    currency: 'SEK',
    maximumFractionDigits: 0
  }).format(averageIncome);


// Formattering med Bootstrap (som ingår i vår mall)
// se https://getbootstrap.com/docs/5.3
// specifikt https://getbootstrap.com/docs/5.3/layout/grid
// och https://getbootstrap.com/docs/5.3/components/card
// (notera dåligt exempel i card med fast bredd, detta borttaget)
//
// Samt se även https://getbootstrap.com/docs/5.3/utilities/api
// fö css-klasser för saker som spacing (margins, bredder)

addToPage(/*html*/`
  <div class="row">
    <div class="col-12 col-md-6 col-lg-4 mb-4">
      <div class="card">
        <div class="card-body">
          <p class="card-text mb-0">Medianålder</p>
          <h1 class="card-title mt-0">${medianAgeFormatted} år</h1>
          <a href="#jamfor-tva-ar" class="btn btn-primary w-100">Se åldersfördelning</a>
        </div>
      </div>
    </div>
    <div class="col-12 col-md-6 col-lg-4 mb-4">
      <div class="card">
        <div class="card-body">
          <p class="card-text mb-0">Medelinkomst</p>
          <h1 class="card-title mt-0">${averageIncomeFormatted}</h1>
          <a href="#visa-ett-ar" class="btn btn-primary w-100">Se inkomster</a>
        </div>
      </div>
    </div>
    <div class="col-12 col-md-6 col-lg-4 mb-4">
      <div class="card">
        <div class="card-body">
          <p class="card-text mb-0">Andel villaägare</p>
          <h1 class="card-title mt-0">${percentageHouseowners}%</h1>
          <a href="#hitta-trender" class="btn btn-primary w-100">Se boendeformer</a>
        </div>
      </div>
    </div>
  </div>
  <div class="row">
    <div class="col-12 col-lg-6 mb-4">
      <div id="controls1"></div>
      <div id="diagram1"></div>
    </div>
    <div class="col-12 col-lg-6 mb-4">
      <div id="controls2"></div>
      <div id="diagram2"></div>
    </div>
  </div>
`);


// Diagram 1

let years = (await dbQuery(
  'SELECT DISTINCT year FROM dataWithMonths'
)).map(x => x.year);

let currentYear = addDropdown('År', years, 2024);
moveLastOutputToHolder('#controls1');

addToPage(/*html*/`
  <h4 class="mt-0">Medeltemperaturer i Malmö ${currentYear}</div>
`);
moveLastOutputToHolder('#controls1');

let dataForChart = await dbQuery(
  `SELECT monthNameShort, temperatureC FROM dataWithMonths WHERE year = '${currentYear}'`
);

// För diagram använder vi drawGoogleChart:s inbyggda `element` istället
// för moveLastOutputToHolder – annars mäts diagrammet mot <main>:s bredd
// (eftersom det ritas innan vi hinner flytta det) och blir för brett.
drawGoogleChart({
  element: '#diagram1',
  type: 'LineChart',
  data: makeChartFriendly(dataForChart, 'månad', '°C'),
  options: {
    height: 500,
    chartArea: { left: 50, right: 0 },
    curveType: 'function',
    pointSize: 5,
    pointShape: 'circle',
    vAxis: { format: '# °C' },
    title: `Medeltemperatur per månad i Malmö ${currentYear} (°C)`
  }
});

// the same db query as before, but with the long month names
let dataForTable = await dbQuery(
  `SELECT monthName, temperatureC FROM dataWithMonths WHERE year = '${currentYear}'`
);

// Diagram 2

let year1 = addDropdown('År 1', years, 1964);
moveLastOutputToHolder('#controls2');
let year2 = addDropdown('År 2', years, 2024);
moveLastOutputToHolder('#controls2');

addToPage(/*html*/`
  <h4 class="mt-0">Jämförelse mellan år ${year1} och år ${year2}</div>
`);
moveLastOutputToHolder('#controls2');

// in order to get the two years to compare
// we perform a join between two subselects
let dataForChart2 = await dbQuery(`
  SELECT monthName1 AS monthName, temp1, temp2 FROM
    (SELECT monthNameShort AS monthName1, temperatureC AS temp1 FROM dataWithMonths WHERE year = '${year1}') AS t1,
    (SELECT monthNameShort AS monthName2, temperatureC AS temp2 FROM dataWithMonths WHERE year = '${year2}') AS t2
  WHERE t1.monthName1 = t2.monthName2
`);

drawGoogleChart({
  element: '#diagram2',
  type: 'LineChart',
  data: makeChartFriendly(dataForChart2, 'månad', `°C ${year1}`, `°C ${year2}`),
  options: {
    height: 500,
    chartArea: { left: 50, right: 0 },
    curveType: 'function',
    pointSize: 5,
    pointShape: 'circle',
    vAxis: { format: '# °C' },
    title: `Medeltemperatur per månad i Malmö, jämförelse mellan år ${year1} och ${year2} (°C)`
  }
});
