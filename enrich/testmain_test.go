package enrich

import (
	"os"
	"testing"

	"artex/db"
)

func TestMain(m *testing.M) {
	db.SuffixTestDatabase("enrich")
	os.Exit(m.Run())
}
