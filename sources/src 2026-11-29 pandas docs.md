---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [pandas docs]
tags: [pandas, python, data-analysis]
---

# pandas docs

## Origin

- **What:** the official pandas documentation, taken as raw reStructuredText from the GitHub repo. User guide pages: `10min`, `dsintro`, `basics`, `indexing`, `io`, `missing_data`, `text`, `duplicates`, `groupby`, `merging`, `reshaping`, `timeseries`, `visualization`, `migration` (Copy-on-Write and string dtype guides), `pyarrow`, `gotchas`, `categorical`. Release notes: `whatsnew/v3.0.0`, `v3.1.0`, `v3.1.1`.
- **Site:** https://pandas.pydata.org/docs/
- **Repo path:** `pandas-dev/pandas` → `doc/source/` at tag **`v3.1.1`** (commit `3dcc6fbbbe`, tagged 2026-11-04 by Joris Van den Bossche). `main` had moved on to the unreleased 3.2.0 notes (last docs commit `f5301b449b`, 2026-11-26); those were not used.
- **Author:** the pandas development team (pandas-dev)
- **Version at capture:** `pandas` **3.1.1** (PyPI, released 2026-11-04). Key dates: 3.0.0 on 2026-01-21, 3.1.0 on 2026-10-22.
- **Raw copy:** `raw/2026-11-29 pandas-docs/` (safe to delete; the quotes below hold the key claims)

## Summary

pandas gives Python two labeled structures, `Series` (one column) and `DataFrame` (a table of columns sharing an index), plus readers and writers for CSV, JSON, Parquet and more.
Selection is by label (`.loc`) or position (`.iloc`), and analysis is built from cleaning methods, split-apply-combine `groupby`, SQL-style `merge`, reshaping (`pivot_table`, `melt`) and time-based `resample`.
pandas 3.0 made Copy-on-Write the only mode (chained assignment never works) and a dedicated `str` dtype the default, and inferred microsecond datetimes. 3.1 added `DataFrame.select`, mask filtering in `filter`, faster parallel `read_csv`, and deprecated `inplace` on methods that never worked in place.

## Key quotes

### Release notes (whatsnew)
- "It is recommended to first upgrade to pandas 2.3 and to ensure your code is working without warnings, before upgrading to pandas 3.0." (v3.0.0, note)
- "Starting with pandas 3.0, a dedicated string data type is enabled by default (backed by PyArrow under the hood, if installed, otherwise falling back to being backed by NumPy ``object``-dtype)." (v3.0.0, string dtype)
- "The ``str`` dtype can only hold strings (or missing values), in contrast to ``object`` dtype. (setitem with non string fails)" · "The missing value sentinel is always ``NaN`` (``np.nan``)" (v3.0.0)
- "The result of *any* indexing operation (subsetting a DataFrame or Series in any way, i.e. including accessing a DataFrame column as a Series) or any method returning a new DataFrame or Series, always *behaves as if* it were a copy in terms of user API." (v3.0.0, Copy-on-Write)
- "**\"chained assignment\"** (updating a DataFrame with multiple setitem steps) **will stop working**. Because this now consistently never works, the ``SettingWithCopyWarning`` is removed, and defensive ``.copy()`` calls to silence the warning are no longer needed." (v3.0.0)
- "under the hood pandas will use views as much as possible, and only copy when needed" (v3.0.0)
- "This release introduces :func:`col` to refer to a DataFrame column by name and build up expressions." (v3.0.0, `pd.col`)
- "The new default resolution when parsing strings is microseconds, falling back to nanoseconds when the precision of the string requires it." (v3.0.0, datetime resolution)
- "One big exception is converting to integers, which will give integers 1000x smaller." (v3.0.0, warning)
- "pandas now uses :py:mod:`zoneinfo` from the standard library … as the default timezone representation" · "``pytz`` is no longer a required dependency of pandas." (v3.0.0)
- Removed aliases: `M` → `ME`, `Q` → `QE`, `Y` → `YE`, `BM` → `BME` (v3.0.0, enforced deprecations)
- "pandas 3.0.0 supports Python 3.11 and higher." (v3.0.0)
- "The ``copy`` keyword has no effect starting with 3.0, so it can be safely removed from your code." (v3.0.0, deprecations)
- ":meth:`DataFrame.select` returns a new DataFrame containing the specified columns." (v3.1.0)
- ":meth:`DataFrame.filter` and :meth:`Series.filter` now accept a boolean mask through the new ``cond`` keyword" (v3.1.0)
- "A single-threaded read is typically two to three times faster than in 3.0" · "large files are now read in parallel across several CPU cores … a local, uncompressed file of at least 5 MB" (v3.1.0, read_csv)
- "The ``inplace`` keyword is deprecated (and will eventually be removed) for all methods that do not actually work \"inplace\"" · covers `drop`, `rename`, `rename_axis`, `reset_index`, `set_index`, `dropna`, `drop_duplicates`, `sort_values`, `sort_index`, `eval`, `query` (v3.1.0)
- "Other methods, such as :meth:`~DataFrame.fillna` and :meth:`~DataFrame.replace`, which can actually update the underlying values, keep the keyword" (v3.1.0)
- "construction with numeric input will now also default to microseconds" (v3.1.0)
- "pandas now requires NumPy >= 2.0.2." (v3.1.0)
- "Deprecated ``engine=\"fastparquet\"`` and ``engine=\"auto\"`` in :func:`read_parquet` … The ``fastparquet`` library has been retired" (v3.1.0)
- "Deprecated the ``convert_dates`` and ``keep_default_dates`` keywords in :func:`read_json`." (v3.1.0)

### Migration guide (Copy-on-Write and strings)
- "Copy-on-Write is the default and only mode in pandas 3.0." (migration)
- "**Chained assignment will never work** ``loc`` should be used as an alternative." (migration)
- "Accessing the underlying array of a pandas object will return a read-only view" (migration)
- "Updating a column selected from a :class:`DataFrame` with an inplace method will also not work anymore." (migration)
- "Creating multiple references keeps unnecessary references alive and thus will hurt performance with Copy-on-Write." (migration, Patterns to avoid)
- "To check for columns with string data, you should instead use: ``ser.dtype == \"str\"``" · "you can use the :func:`pandas.api.types.is_string_dtype` function" (migration, strings)
- "When checking for a missing value … you should use the :func:`pandas.isna` function." (migration, strings)

### User guide
- "Fundamentally, **data alignment is intrinsic**. The link between labels and data will not be broken unless done so explicitly by you." (dsintro)
- ":class:`Series` is a one-dimensional labeled array capable of holding any data type" · ":class:`DataFrame` is a 2-dimensional labeled data structure with columns of potentially different types. You can think of it like a spreadsheet or SQL table, or a dict of Series objects." (dsintro)
- "The result of an operation between unaligned :class:`Series` will have the **union** of the indexes involved." (dsintro)
- ":meth:`~pandas.DataFrame.assign` **always** returns a copy of the data, leaving the original DataFrame untouched." (dsintro)
- "``.loc`` is primarily label based … ``.loc`` will raise ``KeyError`` when the items are not found." · "contrary to usual Python slices, **both** the start and the stop are included" (indexing)
- "``.iloc`` is primarily integer position based … ``.iloc`` will raise ``IndexError`` if a requested indexer is out-of-bounds, except *slice* indexers" (indexing)
- "The operators are: ``|`` for ``or``, ``&`` for ``and``, and ``~`` for ``not``. These **must** be grouped by using parentheses" (indexing)
- "``df[col] = value`` **replaces** the column." · "``df.loc[:, col] = value`` … **sets the values in place** in the existing column. The original dtype is preserved" (indexing)
- "By default, the first observed row of a duplicate set is considered unique, but each method has a ``keep`` parameter" (indexing, Duplicate data)
- "pandas uses different sentinel values to represent a missing … depending on the data type." (`NaN`, `NaT`, `NA`) (missing_data)
- "pandas reductions such as :meth:`Series.std` … skip missing values by default" · "When summing data, NA values or empty data will be treated as zero." (missing_data)
- Default NA strings in `read_csv` include `'N/A'`, `'NA'`, `'NULL'`, `'null'`, `'NaN'`, `'None'`, `''` (io, NA values)
- "If a column or index contains an unparsable date, the entire column or index will be returned unaltered as an object data type. For non-standard datetime parsing, use :func:`to_datetime` after ``pd.read_csv``." (io)
- "Parquet is designed to faithfully serialize and de-serialize ``DataFrame`` s, supporting all of the pandas dtypes" · "The DataFrame index is written as separate column(s) when it is a non-default range index." (io, Parquet)
- "pandas provides a utility function to take a dict or list of dicts and *normalize* this semi-structured data into a flat table." (io, json_normalize)
- "Pass ``errors='coerce'`` to convert unparsable data to ``NaT`` (not a time)" (timeseries)
- ":meth:`~Series.resample` is a time-based groupby, followed by a reduction method on each of its groups." (timeseries)
- "**Splitting** the data into groups … **Applying** a function to each group independently … **Combining** the results" · aggregation, transformation, filtration (groupby)
- "An operation that is split into multiple steps using built-in GroupBy operations will be more efficient than using the ``apply`` method with a user-defined Python function." (groupby)
- "A transformation is a GroupBy operation whose result is indexed the same as the one being grouped." (groupby)
- ":func:`~pandas.merge` performs join operations similar to relational databases like SQL." · "The ``validate`` argument checks whether the uniqueness of merge keys." (merging)
- "If ``True``, a Categorical-type column called ``_merge`` will be added" with `left_only` · `right_only` · `both` (merging, indicator)
- ":func:`~pandas.pivot_table` can be used to create spreadsheet-style pivot tables." (reshaping)
- "[melt is] useful to reshape a :class:`DataFrame` into a format where one or more columns are *identifier variables*, while all other columns … are \"unpivoted\" to the row axis" (reshaping)
- "The ``plot`` method on Series and DataFrame is just a simple wrapper around :meth:`plt.plot() <matplotlib.axes.Axes.plot>`" (visualization)

### Added for the weekly report scenario (same docs, v3.1.1, read 2026-11-29)
- "``tz_localize(None)`` will remove the time zone yielding the local time representation." · "``tz_convert(None)`` will remove the time zone after converting to UTC time." (timeseries, Time zone handling)
- "W\-SUN", "weekly frequency, week ends on Sunday. Same as 'W'" (timeseries, Anchored offsets)
- "Regular intervals of time are represented by ``Period`` objects in pandas while sequences of ``Period`` objects are collected in a ``PeriodIndex``, which can be created with the convenience function ``period_range``." (timeseries, Time span representation)
- "Adding and subtracting integers from periods shifts the period by its own frequency." (timeseries, Period)
- "To *reindex* means to conform the data to match a given set of labels along a particular axis." · "Inserts missing value (NA) markers in label locations where no data for that label existed" (basics, Reindexing)
- `diff`: "Compute the difference between adjacent values within each group" · `pct_change`: "Compute the percent change between adjacent values within each group" (groupby, Built-in transformation methods)
- "the ``observed`` keyword controls whether to return a cartesian product of all possible groupers values (``observed=False``) or only those that are observed groupers (``observed=True``)." (groupby, Handling of (un)observed Categorical values)
- API reference docstrings in the installed pandas 3.1.1: `to_datetime` `utc=True`: "the function *always* returns a timezone-aware UTC-localized" result · `format="ISO8601"`: "to parse any ISO8601 time string (not necessarily in exactly the same format)" · `MultiIndex.from_product`: "Make a MultiIndex from the cartesian product of multiple iterables." · `reindex` `fill_value`: "Value to use for missing values. Defaults to NaN, but can be any \"compatible\" value."

## Notes created

[[_pandas|pandas]] (entry) · [[pandas Overview]] · [[pandas Series and DataFrame]] · [[pandas 3 Changes and Copy-on-Write]] · [[pandas Reading and Writing Data]] · [[pandas Selecting Data]] · [[pandas Cleaning Data]] · [[pandas Text and Dates]] · [[pandas GroupBy and Aggregation]] · [[pandas Merge Join and Concat]] · [[pandas Pivot and Melt]] · [[pandas Time Series Basics]] · [[pandas Plotting]] · [[pandas Analytics Workflow]] · [[pandas Scenario - Weekly Applications Report per Company]] (practice)

## Not captured yet (still in the docs)

MultiIndex and advanced indexing · window functions beyond `rolling` · categorical dtype in depth · SQL, Excel, HDF5, Iceberg IO · Styler (table visualization) · scaling to large datasets and `enhancingperf` · user-defined functions and `apply` performance · the 3.2.0 notes on `main`
