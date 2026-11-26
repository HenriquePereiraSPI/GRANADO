# -*- coding: utf-8 -*-
"""
Envia os produtos do Excel de PRODUCAO (Carga_Inicial_Item_Prod.xlsx) para o
GRD_CreateProductWS de PROD, UMA chamada por produto:

    {
      "Inputs": {
        "productCode": "...",        # SKU code (coluna productCode)
        "description": "...",
        "descriptionLong": "...",
        "uom": "...",
        "uomConversions": [ {"UOMFrom":"..","UOMTo":"..","Factor":..}, ... ]
      }
    }

Uso:
    python enviar_produtos_apriso_prod.py                       # simula (dry-run), nao chama a API
    python enviar_produtos_apriso_prod.py --execute --limit 2   # envia 2 produtos (teste)
    python enviar_produtos_apriso_prod.py --execute             # envia TODOS
    Opcoes: --start N  --limit N  --delay S  --no-verify-ssl  --codes-file arq.txt

Requisitos: pip install pandas openpyxl requests
"""

import argparse
import csv
import importlib.util
import json
import os
import sys
import time
from datetime import datetime

import pandas as pd
import requests

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Reaproveita os helpers (_clean_scalar, _parse_uom_conversions, _to_json sem
# notacao cientifica, parse_apriso_response).
_spec = importlib.util.spec_from_file_location(
    "cad", os.path.join(BASE_DIR, "cadastro_produtos_apriso.py")
)
cad = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(cad)

EXCEL_PATH = os.path.join(BASE_DIR, "Carga_Inicial_Item_Prod.xlsx")
SHEET_NAME = "Planilha1"
API_URL = "https://MES-WEB-PD01.granado.com.br/apriso/httpServices/operations/GRD_CreateProductWS"

# Autenticacao: lida de variaveis de ambiente (nao deixe as chaves no codigo).
#   PowerShell:  $env:APRISO_API_KEY = "..."; $env:APRISO_CLIENT_APP = "..."
API_KEY = os.environ.get("APRISO_API_KEY", "")
CLIENT_APPLICATION = os.environ.get("APRISO_CLIENT_APP", "")

HTTP_TIMEOUT = 60


def build_inputs(row):
    return {
        "productCode": cad._clean_scalar(row.get("productCode")),
        "description": cad._clean_scalar(row.get("description")),
        "descriptionLong": cad._clean_scalar(row.get("descriptionLong")),
        "uom": cad._clean_scalar(row.get("uom")),
        "uomConversions": cad._parse_uom_conversions(row.get("uomConversions")),
    }


def build_body(row):
    # _to_json evita 1e-05 (o DFC do Apriso nao aceita notacao cientifica)
    return '{"Inputs":' + cad._to_json(build_inputs(row)) + "}"


def main():
    p = argparse.ArgumentParser(description="Envia produtos ao GRD_CreateProductWS de PROD (1 chamada por produto).")
    p.add_argument("--excel", default=EXCEL_PATH)
    p.add_argument("--sheet", default=SHEET_NAME)
    p.add_argument("--url", default=API_URL)
    p.add_argument("--execute", action="store_true", help="Chama a API de verdade (sem isso, so simula).")
    p.add_argument("--start", type=int, default=0)
    p.add_argument("--limit", type=int, default=None)
    p.add_argument("--delay", type=float, default=0.0)
    p.add_argument("--timeout", type=int, default=HTTP_TIMEOUT)
    p.add_argument("--no-verify-ssl", action="store_true")
    p.add_argument("--codes-file", default=None,
                   help="Arquivo texto com 1 productCode por linha; envia SOMENTE esses produtos.")
    args = p.parse_args()

    if not os.path.isfile(args.excel):
        sys.exit("ERRO: Excel nao encontrado: %s" % args.excel)

    df = pd.read_excel(args.excel, sheet_name=args.sheet, dtype=str)

    if args.codes_file:
        if not os.path.isfile(args.codes_file):
            sys.exit("ERRO: codes-file nao encontrado: %s" % args.codes_file)
        with open(args.codes_file, encoding="utf-8") as fh:
            codes = [ln.strip() for ln in fh if ln.strip()]
        pc = df["productCode"].astype(str).str.strip()
        df = df[pc.isin(set(codes))].reset_index(drop=True)
        achados = set(pc[pc.isin(set(codes))].tolist())
        faltando = [c for c in codes if c not in achados]
        print("Filtro por codigos: %d na lista — %d encontrados, %d ausentes."
              % (len(codes), len(df), len(faltando)))
        if faltando:
            print("AUSENTES (nao enviados): " + ", ".join(faltando))

    total = len(df)
    end = total if args.limit is None else min(total, args.start + args.limit)
    df_slice = df.iloc[args.start:end]
    print("Excel: %s (aba %s) — %d linhas. Processando %d..%d (%d)."
          % (args.excel, args.sheet, total, args.start, end - 1, len(df_slice)))
    print("URL: %s" % args.url)
    if not args.execute:
        print("*** MODO SIMULACAO (dry-run) — a API NAO sera chamada. Use --execute. ***")

    if args.no_verify_ssl:
        requests.packages.urllib3.disable_warnings()  # type: ignore

    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": "ApiKey " + API_KEY,
        "X-Client-Application": CLIENT_APPLICATION,
    }

    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    modo = "envio" if args.execute else "simulacao"
    result_path = os.path.join(BASE_DIR, "resultado_prod_%s_%s.csv" % (modo, ts))
    session = requests.Session()
    ok = err = 0

    with open(result_path, "w", newline="", encoding="utf-8-sig") as fout:
        w = csv.writer(fout, delimiter=";")
        w.writerow(["linha_excel", "productCode", "description", "http_status", "sucesso", "resposta"])

        for pos, (idx, row) in enumerate(df_slice.iterrows(), start=1):
            pcode = cad._clean_scalar(row.get("productCode"))
            desc = cad._clean_scalar(row.get("description"))
            linha = idx + 2  # linha no Excel (1 = cabecalho)
            try:
                body = build_body(row)
            except Exception as exc:
                err += 1
                w.writerow([linha, pcode, desc, "", "NAO", "Falha ao montar: %s" % exc])
                print("[%d/%d] linha %d ERRO_MONTAGEM (%s): %s" % (pos, len(df_slice), linha, pcode, exc))
                continue

            if not args.execute:
                w.writerow([linha, pcode, desc, "", "SIMULADO", "OK (dry-run)"])
                if pos <= 3:
                    print("[%d/%d] linha %d SIMULADO (%s)" % (pos, len(df_slice), linha, pcode))
                continue

            try:
                resp = session.post(
                    args.url,
                    data=body.encode("utf-8"),
                    headers=headers,
                    timeout=args.timeout,
                    verify=not args.no_verify_ssl,
                )
                success, msg = cad.parse_apriso_response(resp)
                if len(msg) > 1000:
                    msg = msg[:1000] + "...(truncado)"
                if success:
                    ok += 1
                else:
                    err += 1
                w.writerow([linha, pcode, desc, resp.status_code, "SIM" if success else "NAO", msg])
                print("[%d/%d] linha %d %s HTTP %s (%s) %s"
                      % (pos, len(df_slice), linha, "OK" if success else "ERRO",
                         resp.status_code, pcode, msg))
            except Exception as exc:
                err += 1
                w.writerow([linha, pcode, desc, "", "NAO", "Excecao: %s" % exc])
                print("[%d/%d] linha %d ERRO_HTTP (%s): %s" % (pos, len(df_slice), linha, pcode, exc))

            fout.flush()
            if args.delay > 0:
                time.sleep(args.delay)

    print("\n" + "=" * 56)
    print("RESUMO  processadas=%d  sucesso=%d  erro=%d" % (len(df_slice), ok, err))
    print("Relatorio: %s" % result_path)
    print("=" * 56)


if __name__ == "__main__":
    main()
