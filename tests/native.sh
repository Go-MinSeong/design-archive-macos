#!/bin/bash
set -euo pipefail
mkdir -p .build
swiftc mac/Library.swift tests/LibraryTests.swift -o .build/library-tests
.build/library-tests
