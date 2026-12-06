let visitedOtherRoute = false;

export function markVisitedOtherRoute(): void {
  visitedOtherRoute = true;
}

export function hasVisitedOtherRoute(): boolean {
  return visitedOtherRoute;
}
