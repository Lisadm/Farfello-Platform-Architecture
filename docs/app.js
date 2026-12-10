import { products, ReleaseDemo } from './release-demo.js';

const productList = document.querySelector('#products');
const scenario = document.querySelector('#scenario');
const journalResult = document.querySelector('#result');
const journalStages = document.querySelector('#stages');
const productButtons = new Map();
let demo = new ReleaseDemo();
let selectedProductId = products[0].id;

function createText(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function renderProducts() {
  for (const [productId, button] of productButtons) {
    button.setAttribute('aria-pressed', String(productId === selectedProductId));
    button.querySelector('.product-release').textContent = `Активен ${demo.activeRelease(productId)}`;
  }
  const candidate = demo.candidate(selectedProductId);
  document.querySelector('#application').textContent = `apps/${selectedProductId}-web`;
  document.querySelector('#parent-release').textContent = candidate.parentReleaseId;
  document.querySelector('#next-release').textContent = candidate.releaseId;
}

function renderResult(result, product) {
  const otherProduct = products.find(({ id }) => id !== product.id);
  const otherRelease = demo.activeRelease(otherProduct.id);
  const statusText = {
    activated: `Новая версия ${result.activeReleaseId} активна.`,
    blocked: `Кандидат ${result.manifest.releaseId} остановлен. Активна версия ${result.activeReleaseId}.`,
    rolled_back: `Версия ${result.manifest.releaseId} откатилась до ${result.activeReleaseId}.`,
  };
  journalResult.dataset.state = result.status;
  journalResult.textContent = `${product.label}. ${statusText[result.status]} ${otherProduct.label} по-прежнему работает на ${otherRelease}.`;
  journalStages.replaceChildren(...result.stages.map((stage) => {
    const item = document.createElement('li');
    item.className = stage.failed ? 'stage failed' : 'stage';
    item.append(createText('strong', '', stage.name), createText('span', '', stage.detail));
    return item;
  }));
  journalStages.hidden = false;
}

for (const product of products) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'product';
  button.append(
    createText('span', 'product-title', product.label),
    createText('span', 'product-description', product.description),
    createText('span', 'product-release', ''),
  );
  button.addEventListener('click', () => {
    selectedProductId = product.id;
    renderProducts();
  });
  productButtons.set(product.id, button);
  productList.append(button);
}

document.querySelector('#run').addEventListener('click', () => {
  const result = demo.run(selectedProductId, scenario.value);
  const product = products.find(({ id }) => id === selectedProductId);
  renderProducts();
  renderResult(result, product);
});

document.querySelector('#reset').addEventListener('click', () => {
  demo = new ReleaseDemo();
  selectedProductId = products[0].id;
  scenario.value = 'healthy';
  journalResult.dataset.state = '';
  journalResult.textContent = 'Выберите сценарий и запустите релиз.';
  journalStages.replaceChildren();
  journalStages.hidden = true;
  renderProducts();
});

renderProducts();
