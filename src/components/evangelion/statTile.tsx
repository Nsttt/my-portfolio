// Solid port of EVA-UI's EvaStatTile (eva-stat-tile).
interface Props {
  label: string;
  value: number;
  unit?: string;
}

export default function StatTile(props: Props) {
  return (
    <div class="eu-sync-ro eu-sync-part">
      <span class="eu-sync-ro-k">{props.label}</span>
      <span class="eu-sync-ro-v">
        <b>{String(props.value).padStart(2, "0")}</b>
        {props.unit && <small>{props.unit}</small>}
      </span>
    </div>
  );
}
