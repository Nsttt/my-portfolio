import { createEffect, createSignal, onMount, Show } from "solid-js";
import StatTile from "./evangelion/statTile";

interface SearchProps {
  placeholder?: string;
  archiveStats?: { count: number; topics: number; years: number };
  itemClass: string;
  containerId: string;
  toolName?: string;
  toolDescription?: string;
}

const toSnakeCase = (value: string) => value.replaceAll("-", "_");

export default function Search(props: SearchProps) {
  const [searchTerm, setSearchTerm] = createSignal("");
  const [stats, setStats] = createSignal(props.archiveStats);
  const [noResults, setNoResults] = createSignal(false);
  let items: NodeListOf<HTMLElement>;
  let input!: HTMLInputElement;
  let container: HTMLElement | null;

  onMount(() => {
    container = document.getElementById(props.containerId);
    if (!container) return;
    items = container.querySelectorAll<HTMLElement>(`.${props.itemClass}`);

    const query = new URLSearchParams(window.location.search).get("q");
    if (query) setSearchTerm(query);
  });

  createEffect(() => {
    const term = searchTerm();
    if (!items) return;

    const searchLower = term.trim().toLowerCase();
    const tag =
      props.archiveStats && searchLower.startsWith("#")
        ? searchLower.slice(1)
        : "";
    let visibleCount = 0;
    let years = 0;
    const topics = new Set<string>();

    items.forEach((item) => {
      const { title, subtitle, description, place, lang, category, tags } =
        item.dataset;
      const keywords = tags ? tags.split(",") : [];
      const matches = tag
        ? keywords.includes(tag)
        : [
            title,
            subtitle,
            description,
            place,
            lang,
            category,
            keywords.join(" "),
          ].some((field) => field?.includes(searchLower));

      item.hidden = !matches;
      if (!matches) return;
      visibleCount++;
      if (props.archiveStats) {
        keywords.forEach((keyword) => topics.add(keyword));
      }
    });

    container
      ?.querySelectorAll<HTMLElement>("[data-search-group]")
      .forEach((group) => {
        const count = group.querySelectorAll(
          `.${props.itemClass}:not([hidden])`,
        ).length;
        group.hidden = count === 0;
        if (count) years++;

        const id = group.querySelector("h2")?.id;
        const link = container?.querySelector<HTMLElement>(
          `[data-year-link="${id}"]`,
        );
        if (!link) return;
        // Keep the scale and positions fixed as results change, but never
        // offer a jump to a year that's been filtered out.
        if (count) link.setAttribute("href", `#${id}`);
        else link.removeAttribute("href");
        link.querySelector("[data-count]")!.textContent = String(count);
        const segments = link.querySelectorAll<HTMLElement>(".eu-life-seg");
        segments.forEach((cell, i) => {
          cell.dataset.lit = String(segments.length - i <= count);
        });
      });

    if (props.archiveStats) {
      setStats({ count: visibleCount, topics: topics.size, years });
    }
    setNoResults(visibleCount === 0);
    if (container) container.hidden = visibleCount === 0;
  });

  const changeQuery = (value: string) => {
    setSearchTerm(value);
    // A changed or cleared shortcut should not come back on refresh.
    const url = new URL(location.href);
    if (url.searchParams.has("q")) {
      url.searchParams.delete("q");
      history.replaceState(history.state, "", url);
    }
  };

  const toolName = () =>
    props.toolName || `filter_${toSnakeCase(props.containerId)}`;
  const toolDescription = () =>
    props.toolDescription ||
    "Filter the visible content list by title, description, metadata, or tags.";

  return (
    <form
      class="search"
      role="search"
      method="get"
      tool-name={toolName()}
      tool-description={toolDescription()}
    >
      <div class="eu-input-group">
        <svg
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6" />
        </svg>
        <input
          class="eu-input"
          ref={input}
          name="q"
          type="search"
          aria-label={props.placeholder || "Search"}
          autocomplete="off"
          placeholder={props.placeholder || "Search..."}
          value={searchTerm()}
          onInput={(e) => changeQuery(e.currentTarget.value)}
          tool-param-description="Search query used to filter visible page content."
        />
        <button
          class="eu-input-clear"
          type="button"
          aria-label="Clear search"
          disabled={!searchTerm()}
          onClick={() => {
            changeQuery("");
            input.focus();
          }}
        >
          Clear
        </button>
      </div>
      <Show when={stats()}>
        {(current) => (
          <div
            class="eu-sync-readouts"
            role="status"
            aria-label="Matching entries"
          >
            <StatTile label="Entries" value={current().count} />
            <StatTile label="Tags" value={current().topics} />
            <StatTile label="Years" value={current().years} />
          </div>
        )}
      </Show>
      {noResults() && (
        <div
          class="eu-alert"
          data-variant="warning"
          id="no-results"
          role="status"
        >
          <div class="eu-alert-rail" aria-hidden="true" />
          <div class="eu-alert-body">
            <div class="eu-alert-head">
              <span class="eu-alert-title">No results found</span>
            </div>
            <p class="eu-alert-desc">
              Try another keyword or clear the search.
            </p>
          </div>
        </div>
      )}
    </form>
  );
}
