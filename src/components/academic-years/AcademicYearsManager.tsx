"use client";

import { useRef, useState, type FormEvent } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { academicYearsUiTranslations } from "@/lib/i18n/translations";
import styles from "./AcademicYearsManager.module.css";

type AcademicYear = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
};

type Props = {
  initialAcademicYears: AcademicYear[];
};

function isAcademicYear(value: unknown): value is AcademicYear {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "startDate" in value &&
    typeof value.startDate === "string" &&
    "endDate" in value &&
    typeof value.endDate === "string" &&
    "isActive" in value &&
    typeof value.isActive === "boolean"
  );
}

export default function AcademicYearsManager({
  initialAcademicYears,
}: Props) {
  const { locale, direction } = useLanguage();
  const labels = academicYearsUiTranslations[locale];
  const [academicYears, setAcademicYears] =
    useState<AcademicYear[]>(initialAcademicYears);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [invalidName, setInvalidName] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  async function createAcademicYear(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setInvalidName(false);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError(labels.requiredError);
      setInvalidName(true);
      nameInputRef.current?.focus();
      return;
    }

    try {
      setLoading(true);
      const response = await fetch("/api/academic-years", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: trimmedName }),
      });

      const payload: unknown = await response.json();

      if (!response.ok) {
        const responseError =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : labels.createFailed;
        throw new Error(responseError);
      }

      const createdYear =
        typeof payload === "object" &&
        payload !== null &&
        "academicYear" in payload
          ? payload.academicYear
          : null;

      if (!isAcademicYear(createdYear)) {
        throw new Error(labels.invalidResponse);
      }

      setAcademicYears((current) => [...current, createdYear]);
      setName("");
      setSuccess(labels.created);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : labels.createFailed,
      );
    } finally {
      setLoading(false);
    }
  }

  const activeYears = academicYears.filter((year) => year.isActive).length;
  const recordLabel =
    academicYears.length === 1 ? labels.oneRecord : labels.records;
  const fieldDescriptionId = invalidName
    ? "academic-year-error academic-year-help"
    : "academic-year-help";

  return (
    <main className={styles.container} dir={direction}>
      <div className={styles.content}>
        <header className={styles.pageHeader}>
          <div className={styles.headingGroup}>
            <div className={styles.iconBox} aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="5" width="18" height="16" rx="1" />
                <path d="M16 3v4M8 3v4M3 10h18" />
              </svg>
            </div>
            <div className={styles.titleGroup}>
              <h1 className={styles.pageTitle}>{labels.title}</h1>
              <p className={styles.pageDescription}>{labels.description}</p>
            </div>
          </div>
        </header>

        <section className={styles.summary} aria-label={labels.summary}>
          <div className={styles.summaryItem}>
            <span className={styles.summaryLabel}>{labels.totalYears}</span>
            <span className={styles.summaryValue}>{academicYears.length}</span>
          </div>
          <div className={styles.summaryItem}>
            <span className={styles.summaryLabel}>{labels.activeYears}</span>
            <span className={styles.summaryValue}>{activeYears}</span>
          </div>
        </section>

        <section
          className={styles.registerSection}
          aria-labelledby="create-academic-year-title"
        >
          <div className={styles.sectionHeader}>
            <div>
              <h2
                id="create-academic-year-title"
                className={styles.sectionTitle}
              >
                {labels.createTitle}
              </h2>
              <p className={styles.sectionDescription}>
                {labels.createDescription}
              </p>
            </div>
          </div>

          {error && (
            <div id="academic-year-error" className={styles.alertError} role="alert">
              <strong>{labels.errorHeading}</strong>
              <p>{error}</p>
            </div>
          )}

          {success && (
            <div className={styles.alertSuccess} role="status" aria-live="polite">
              <strong>{labels.successHeading}</strong>
              <p>{success}</p>
            </div>
          )}

          <form
            onSubmit={createAcademicYear}
            className={styles.form}
            aria-busy={loading}
          >
            <div className={styles.field}>
              <label htmlFor="academic-year-name" className={styles.label}>
                {labels.nameLabel}
                <span className={styles.required}>
                  {" "}
                  ({labels.required})
                </span>
              </label>
              <input
                ref={nameInputRef}
                id="academic-year-name"
                name="name"
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError("");
                  setSuccess("");
                  setInvalidName(false);
                }}
                placeholder={labels.namePlaceholder}
                className={styles.input}
                autoComplete="off"
                maxLength={100}
                required
                aria-required="true"
                aria-invalid={invalidName}
                aria-describedby={fieldDescriptionId}
                disabled={loading}
              />
              <p id="academic-year-help" className={styles.helperText}>
                {labels.nameHelper}
              </p>
            </div>

            <div className={styles.formFooter}>
              <button
                type="submit"
                disabled={loading}
                className={styles.submitButton}
              >
                {loading && <span className={styles.spinner} aria-hidden="true" />}
                {loading ? labels.creating : labels.create}
              </button>
            </div>
          </form>
        </section>

        <section
          className={styles.listSection}
          aria-labelledby="registered-academic-years-title"
        >
          <div className={styles.sectionHeader}>
            <div>
              <h2
                id="registered-academic-years-title"
                className={styles.sectionTitle}
              >
                {labels.registeredTitle}
              </h2>
              <p className={styles.sectionDescription}>
                {labels.registeredDescription}
              </p>
            </div>
            <span className={styles.countLabel}>
              {academicYears.length} {recordLabel}
            </span>
          </div>

          {academicYears.length === 0 ? (
            <div className={styles.emptyState}>
              <h3>{labels.emptyTitle}</h3>
              <p>{labels.emptyDescription}</p>
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">{labels.yearColumn}</th>
                    <th scope="col">{labels.startDate}</th>
                    <th scope="col">{labels.endDate}</th>
                    <th scope="col">{labels.status}</th>
                  </tr>
                </thead>
                <tbody>
                  {academicYears.map((year) => (
                    <tr key={year.id}>
                      <th scope="row" className={styles.yearName}>
                        {year.name}
                      </th>
                      <td className={styles.dateValue}>{year.startDate}</td>
                      <td className={styles.dateValue}>{year.endDate}</td>
                      <td>
                        <span
                          className={
                            year.isActive
                              ? styles.activeBadge
                              : styles.inactiveBadge
                          }
                        >
                          {year.isActive ? labels.active : labels.closed}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className={styles.pageFooter}>
          <span>{labels.footerLabel}</span>
          <span>
            {academicYears.length} {labels.registered}
          </span>
        </footer>
      </div>
    </main>
  );
}
