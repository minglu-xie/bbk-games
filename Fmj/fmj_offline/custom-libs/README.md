# Custom LIB Versions

Put compatible `LIB` files in this folder, then run:

```sh
python3 tools/lib_to_fmj_custom_versions.py
```

The command generates `../js/libs/custom-fmj-versions.js`. Commit both the original `.lib` file and the generated JavaScript file before pushing. The game can then offer the version directly in its desktop selector and mobile `LIB` menu.

Only files that begin with the `LIB` signature are accepted. The original file is published with the repository, so only add game data you are allowed to distribute publicly.
