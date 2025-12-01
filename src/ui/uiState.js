export let selectedShopUnit = null;
export let selectedUnitForMove = null;

export function setSelectedShopUnit(unit) {
  selectedShopUnit = unit;
  selectedUnitForMove = null;
}

export function clearSelectedShopUnit() {
  selectedShopUnit = null;
}

export function setSelectedUnitForMove(unit) {
  selectedUnitForMove = unit;
}

export function clearSelectedUnitForMove() {
  selectedUnitForMove = null;
}

