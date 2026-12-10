import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiException implements Exception {
  ApiException(this.message, {this.status});

  final String message;
  final int? status;

  @override
  String toString() => message;
}

String normalizeBase(String value) {
  var base = value.trim();
  while (base.endsWith('/')) {
    base = base.substring(0, base.length - 1);
  }
  return base;
}

String messageFromBody(String body, int status) {
  if (body.isEmpty) return 'Request failed ($status)';
  try {
    final data = jsonDecode(body);
    if (data is Map) {
      if (data['detail'] != null) return data['detail'].toString();
      return data.entries.map((entry) {
        final value = entry.value;
        final text = value is List ? value.join(' ') : value.toString();
        return entry.key == 'non_field_errors' ? text : '${entry.key}: $text';
      }).join('\n');
    }
  } catch (_) {}
  return body;
}

class Session extends ChangeNotifier {
  static const defaultBase = String.fromEnvironment(
    'API_BASE',
    defaultValue: 'https://pms.sendora.systems/api',
  );

  String apiBase = defaultBase;
  String? access;
  String? refreshToken;
  Map<String, dynamic>? user;
  bool ready = false;

  Future<void> restore() async {
    final prefs = await SharedPreferences.getInstance();
    apiBase = prefs.getString('apiBase') ?? defaultBase;
    access = prefs.getString('access');
    refreshToken = prefs.getString('refresh');
    if (access != null) {
      try {
        user = Map<String, dynamic>.from(await request('GET', '/auth/me/') as Map);
      } catch (_) {
        await clearSession(notify: false);
      }
    }
    ready = true;
    notifyListeners();
  }

  Future<void> setApiBase(String value) async {
    final next = value.trim().isEmpty ? defaultBase : value.trim();
    apiBase = next;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('apiBase', next);
    notifyListeners();
  }

  Future<void> login(String email, String password) async {
    final data = Map<String, dynamic>.from(
      await request(
        'POST',
        '/auth/login/',
        body: {'email': email.trim(), 'password': password},
        auth: false,
      ) as Map,
    );
    access = data['access'] as String;
    refreshToken = data['refresh'] as String;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('access', access!);
    await prefs.setString('refresh', refreshToken!);
    user = Map<String, dynamic>.from(await request('GET', '/auth/me/') as Map);
    notifyListeners();
  }

  Future<void> logout() async {
    await clearSession();
  }

  Future<void> clearSession({bool notify = true}) async {
    access = null;
    refreshToken = null;
    user = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('access');
    await prefs.remove('refresh');
    if (notify) notifyListeners();
  }

  Future<dynamic> request(
    String method,
    String path, {
    Map<String, dynamic>? body,
    bool retry = true,
    bool auth = true,
  }) async {
    final uri = Uri.parse('${normalizeBase(apiBase)}$path');
    final headers = <String, String>{'Content-Type': 'application/json'};
    if (auth && access != null) {
      headers['Authorization'] = 'Bearer $access';
    }

    http.Response response;
    try {
      switch (method) {
        case 'POST':
          response = await http
              .post(uri, headers: headers, body: jsonEncode(body ?? {}))
              .timeout(const Duration(seconds: 20));
        case 'PATCH':
          response = await http
              .patch(uri, headers: headers, body: jsonEncode(body ?? {}))
              .timeout(const Duration(seconds: 20));
        case 'DELETE':
          response = await http.delete(uri, headers: headers).timeout(const Duration(seconds: 20));
        default:
          response = await http.get(uri, headers: headers).timeout(const Duration(seconds: 20));
      }
    } catch (_) {
      throw ApiException('Cannot reach the API. Check the server address and that it is running.');
    }

    if (response.statusCode == 401 && auth && retry && refreshToken != null && !path.contains('/auth/login')) {
      final refreshed = await _refresh();
      if (refreshed) {
        return request(method, path, body: body, retry: false, auth: auth);
      }
    }

    if (response.statusCode >= 400) {
      throw ApiException(messageFromBody(response.body, response.statusCode), status: response.statusCode);
    }
    if (response.statusCode == 204 || response.body.isEmpty) return null;
    return jsonDecode(response.body);
  }

  Future<bool> _refresh() async {
    final token = refreshToken;
    if (token == null) return false;
    try {
      final response = await http
          .post(
            Uri.parse('${normalizeBase(apiBase)}/auth/refresh/'),
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({'refresh': token}),
          )
          .timeout(const Duration(seconds: 20));
      if (response.statusCode >= 400) {
        await clearSession(notify: false);
        return false;
      }
      final data = jsonDecode(response.body) as Map<String, dynamic>;
      access = data['access'] as String;
      if (data['refresh'] is String) refreshToken = data['refresh'] as String;
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('access', access!);
      await prefs.setString('refresh', refreshToken!);
      return true;
    } catch (_) {
      return false;
    }
  }
}
