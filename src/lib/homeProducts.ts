export const mobileShopUrl = (operator: string) => `/game?view=shop&tab=mobile&operator=${encodeURIComponent(operator)}`;

export const mobileShopSelection = (params: URLSearchParams) =>
  params.get("view") === "shop" && params.get("tab") === "mobile" && !params.has("g")
    ? { operator: params.get("operator") || null }
    : null;