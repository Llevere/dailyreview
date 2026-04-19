import styles from "./content-pill.module.scss";

export default function ContentPill({ type }: { type: string }) {
  const isFull = type === "full";
  return (
    <span className={`${styles.pill} ${isFull ? styles.pillFull : ""}`}>
      {isFull ? "Full" : "Source"}
    </span>
  );
}
