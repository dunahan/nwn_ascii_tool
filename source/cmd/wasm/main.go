package main

import (
    "bytes"
    "encoding/json"
    "fmt"
    "syscall/js"

    "github.com/plenarius/cleanmodels/pkg/mdl"
)

type result struct {
    Error string `json:"error,omitempty"`
    ASCII string `json:"ascii,omitempty"`
    WOK string `json:"wok,omitempty"`
    Name string `json:"name,omitempty"`
    Nodes int `json:"nodes"`
    Animations int `json:"animations"`
    Warnings []mdl.DecompileWarning `json:"warnings,omitempty"`
    Notes []mdl.DecompileWarning `json:"notes,omitempty"`
}

func decompile(_ js.Value, args []js.Value) (out interface{}) {
    var r result
    defer func() {
        if e := recover(); e != nil { r = result{Error: fmt.Sprintf("Decompilation failed: %v", e)} }
        b, err := json.Marshal(r)
        if err != nil { out = `{"error":"Could not encode the result"}` } else { out = string(b) }
    }()
    if len(args) < 2 { r.Error = "Invalid call"; return }
    size := args[0].Get("byteLength").Int()
    if size < 12 || size > 40*1024*1024 { r.Error = "File is too small or larger than 40 MiB"; return }
    data := make([]byte, size)
    js.CopyBytesToGo(data, args[0])
    if data[0] != 0 || data[1] != 0 || data[2] != 0 || data[3] != 0 { r.Error = "Not a recognized binary NWN MDL file (or already ASCII)."; return }
    model, err := mdl.DecompileWithOptions(bytes.NewReader(data), int64(len(data)), mdl.DecompileOptions{KeepVertexSplits: args[1].Bool()})
    if err != nil { r.Error = err.Error(); return }
    var a, w bytes.Buffer
    if err = mdl.Write(model, &a); err != nil { r.Error = err.Error(); return }
    hasWok, err := mdl.WriteWalkmesh(model, &w)
    if err != nil { r.Error = err.Error(); return }
    r.ASCII = a.String(); if hasWok { r.WOK = w.String() }
    r.Name = model.Name; r.Nodes = len(model.Nodes); r.Animations = len(model.Animations)
    r.Warnings = model.Warnings; r.Notes = model.Notes
    return
}

func main() {
    js.Global().Set("nwnDecompile", js.FuncOf(decompile))
    select {}
}
